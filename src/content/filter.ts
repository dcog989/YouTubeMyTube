import { matchEntity } from '../shared/match';
import { scansComments } from '../shared/rules';
import type { BlockerState, CompiledRules, Entity } from '../shared/types';
import { createBatcher } from './batch';
import { closestAcrossShadow, hasAncestorIn } from './dom';
import { cardEntity, commentEntity, entityKey } from './entity';
import {
  CARD_SELECTOR,
  COMMENT_SELECTOR,
  END_SCREEN_SELECTOR,
  HIDDEN_CLASS,
  NESTED_CARD_SELECTOR,
  REEL_SELECTOR,
} from './entity-selectors';
import { type ChannelCache, withCachedChannel } from './menu/channel-cache';
import type { Store } from './store';

export interface FilterEngine {
  hide(element: Element): void;
  show(element: Element): void;
  schedule(root: Element): void;
  rescan(): void;
}

// A dropped lookup waits for a queue slot to free; a failed one waits for the
// cache's own backoff through ChannelCache.retryDelay.
const CHANNEL_QUEUE_RETRY_MS = 1000;

// Reels are the Shorts pager's scroll items. Hiding one collapses its snap
// point and stalls paging, so the evaluator blanks the active reel instead.
function isReel(element: Element): boolean {
  return element.matches(REEL_SELECTOR);
}

function hasChannelRules(rules: CompiledRules): boolean {
  return (
    rules.channelIds.size > 0 ||
    rules.handles.size > 0 ||
    rules.channelNames.size > 0 ||
    rules.channelFilters.length > 0
  );
}

export function createFilterEngine(deps: {
  store: Store;
  evaluate(): void;
  channelCache: ChannelCache;
}): FilterEngine {
  let seen = new WeakMap<Element, string>();
  const { channelCache } = deps;
  const retryTimers = new Set<number>();

  function setHidden(element: Element, hidden: boolean): void {
    element.classList.toggle(HIDDEN_CLASS, hidden);
  }

  function hide(element: Element): void {
    if (isReel(element)) return;
    setHidden(element, true);
  }

  function show(element: Element): void {
    setHidden(element, false);
  }

  function clearHidden(): void {
    document.querySelectorAll(`.${HIDDEN_CLASS}`).forEach((element) => {
      element.classList.remove(HIDDEN_CLASS);
    });
  }

  function outermostCard(node: Element): Element {
    if (!node.matches(NESTED_CARD_SELECTOR)) return node;
    const parent = node.parentElement;
    return parent ? (closestAcrossShadow(parent, CARD_SELECTOR) ?? node) : node;
  }

  function clearRetry(): void {
    for (const timer of retryTimers) window.clearTimeout(timer);
    retryTimers.clear();
  }

  function scheduleRetry(card: Element, videoId: string): void {
    if (!card.isConnected) return;
    const backoff = channelCache.retryDelay(videoId);
    const delayMs = backoff > 0 ? backoff : CHANNEL_QUEUE_RETRY_MS;
    const timer = window.setTimeout(() => {
      retryTimers.delete(timer);
      const snapshot = deps.store.getSnapshot();
      if (!snapshot || !card.isConnected) return;
      seen.delete(card);
      processNode(card, snapshot.state, snapshot.compiled);
    }, delayMs);
    retryTimers.add(timer);
  }

  function requestChannel(card: Element, entity: Entity, compiled: CompiledRules): void {
    if (!entity.videoId || entity.channelId || entity.handle) return;
    // Shorts lockups and end-screen stills name only the video; their channel
    // needs an oEmbed lookup.
    if (!entity.isShorts && !card.matches(END_SCREEN_SELECTOR)) return;
    if (!hasChannelRules(compiled)) return;
    const pending = channelCache.request(entity.videoId);
    if (!pending) {
      if (!channelCache.get(entity.videoId)) scheduleRetry(card, entity.videoId);
      return;
    }
    void pending.then(() => {
      const snapshot = deps.store.getSnapshot();
      if (!snapshot || !card.isConnected) return;
      seen.delete(card);
      processNode(card, snapshot.state, snapshot.compiled);
    });
  }

  function processNode(node: Element, state: BlockerState, compiled: CompiledRules): void {
    if (!state.settings.enabled) return;

    if (node.matches(CARD_SELECTOR)) {
      const card = outermostCard(node);
      // The active reel hosts the player; the evaluator blanks it with the cover.
      if (isReel(card)) return;
      const entity = withCachedChannel(channelCache, cardEntity(card));
      const key = entityKey(entity);
      if (key && seen.get(card) === key) return;
      if (key) seen.set(card, key);
      const blocked = matchEntity(entity, compiled).blocked;
      setHidden(card, blocked);
      if (!blocked) requestChannel(card, entity, compiled);
      return;
    }

    if (scansComments(compiled) && node.matches(COMMENT_SELECTOR)) {
      const entity = commentEntity(node);
      const key = entityKey(entity);
      if (key && seen.get(node) === key) return;
      if (key) seen.set(node, key);
      setHidden(node, matchEntity(entity, compiled).blocked);
    }
  }

  function scan(root: ParentNode, state: BlockerState, compiled: CompiledRules): void {
    root.querySelectorAll(CARD_SELECTOR).forEach((node) => {
      processNode(node, state, compiled);
    });
    if (!scansComments(compiled)) return;
    root.querySelectorAll(COMMENT_SELECTOR).forEach((node) => {
      processNode(node, state, compiled);
    });
  }

  function processSubtree(root: Element, state: BlockerState, compiled: CompiledRules): void {
    const card = closestAcrossShadow(root, CARD_SELECTOR);
    if (card) processNode(card, state, compiled);
    const comment = closestAcrossShadow(root, COMMENT_SELECTOR);
    if (comment) processNode(comment, state, compiled);
    scan(root, state, compiled);
  }

  const batcher = createBatcher<Element>((nodes) => {
    const roots = new Set(nodes);
    const snapshot = deps.store.getSnapshot();
    if (!snapshot) return;
    for (const node of nodes) {
      if (hasAncestorIn(node, roots)) continue;
      processSubtree(node, snapshot.state, snapshot.compiled);
    }
  });

  function rescan(): void {
    clearHidden();
    seen = new WeakMap<Element, string>();
    clearRetry();
    const snapshot = deps.store.getSnapshot();
    if (snapshot?.state.settings.enabled) {
      scan(document, snapshot.state, snapshot.compiled);
    }
    deps.evaluate();
  }

  return { hide, show, schedule: (root) => batcher.add(root), rescan };
}
