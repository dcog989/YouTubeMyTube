import { YOUTUBE_HOME } from '../shared/constants';
import { matchAreaRedirect, matchEntity } from '../shared/match';
import type { Reason } from '../shared/reason';
import type { AreaFlags, CompiledRules, Entity, ParsedUrl } from '../shared/types';
import { isMixPlaylistUrl, isMixWatchUrl, parseYouTubeUrl } from '../shared/url';
import { createCoalescer } from './batch';
import {
  currentContext,
  entityKey,
  isInChannelScope,
  isInOwnerScope,
  isInPageTitleScope,
} from './entity';
import type { OverlayFeedback } from './overlay';
import type { Store } from './store';

const HYDRATION_EVALUATE_MS = 500;
// Cap on waiting for the page's channel/title before releasing a preemptively
// hidden player; without it a markup change would blank every video. It is timed
// from the first evaluation of the video the tab shows, not from the page load,
// because the player is hidden again on every SPA navigation.
const IDENTITY_WAIT_MS = 3000;

const SUPPORTED_KINDS: ReadonlySet<ParsedUrl['kind']> = new Set([
  'video',
  'shorts',
  'live',
  'embed',
  'channel',
  'handle',
]);

const VIDEO_KINDS: ReadonlySet<ParsedUrl['kind']> = new Set(['video', 'shorts', 'live', 'embed']);

// Hide before the first decision on pages that render a player early. Shorts
// swap videos by scrolling without a navigation, so holding them pending would
// flash and pause every new Short; a blocked Short is covered once matched.
export const PENDING_KINDS: ReadonlySet<ParsedUrl['kind']> = new Set(['video', 'live']);

// A full-page overlay would swallow the Shorts pager's scroll input, and the
// full-page channel overlay hides the page UI a video block only needs to cover.
export function blockSurface(kind: ParsedUrl['kind']): 'blank' | 'channel' {
  return VIDEO_KINDS.has(kind) ? 'blank' : 'channel';
}

export function needsIdentity(rules: CompiledRules): boolean {
  return (
    rules.channelIds.size > 0 ||
    rules.handles.size > 0 ||
    rules.channelNames.size > 0 ||
    rules.channelFilters.length > 0 ||
    rules.titleFilters.length > 0
  );
}

// Every field the rules depend on must be present: a title says nothing about a
// channel-id rule, and a channel says nothing about a title filter.
export function hasRequiredIdentity(entity: Entity, rules: CompiledRules): boolean {
  // Channel entries with both an id and a handle populate both sets, but either
  // form identifies the page; requiring both held every Shorts video pending.
  if (rules.channelIds.size > 0 || rules.handles.size > 0) {
    if (!entity.channelId && !entity.handle) return false;
  }
  if (rules.channelNames.size > 0) {
    // A strong identity skips strong name rules; only weak name-only rows still
    // read the display name once the id or handle is known.
    const strong = Boolean(entity.channelId || entity.handle);
    if ((!strong || rules.weakChannelNames.size > 0) && !entity.channelName) return false;
  }
  if (rules.titleFilters.length > 0 && !entity.title) return false;
  if (rules.channelFilters.length > 0 && !entity.channelName && !entity.handle) return false;
  return true;
}

function isRelevantNode(node: Element): boolean {
  // Page microdata is the first place the channel appears; the player DOM comes
  // later, and a channel page names itself only in its header.
  return (
    isInOwnerScope(node) ||
    isInPageTitleScope(node) ||
    isInChannelScope(node) ||
    node.matches('[itemprop], title')
  );
}

export interface PageFacts {
  enabled: boolean;
  kind: ParsedUrl['kind'];
  path: string;
  href: string;
  areas: AreaFlags;
  videoId: string | null;
  // The reason `matchEntity` returned, or null when nothing matched.
  blocked: Reason | null;
  // Whether the rules need the page's channel or title to decide.
  needsIdentity: boolean;
  // Whether the page exposes every channel or title field the rules need.
  hasIdentity: boolean;
  // Time since the video the tab shows was first evaluated.
  waitedMs: number;
}

export type PageDecision =
  | { action: 'clear'; resetIdentity: boolean }
  | { action: 'redirect' }
  | { action: 'blank'; reason: Reason }
  | { action: 'channel'; reason: Reason }
  | { action: 'pending' };

// The order is the contract: an area redirect wins over everything, a matched
// rule wins over the mix cover, and a missing identity only holds the player
// while the rules still need it.
export function decidePage(facts: PageFacts): PageDecision {
  if (!facts.enabled) return { action: 'clear', resetIdentity: true };
  if (matchAreaRedirect(facts.path, facts.areas).blocked) return { action: 'redirect' };
  // The full mix page has no player to cover, so it redirects like an area.
  if (facts.areas.mixPlaylists && isMixPlaylistUrl(facts.href)) return { action: 'redirect' };
  if (!SUPPORTED_KINDS.has(facts.kind)) return { action: 'clear', resetIdentity: true };
  if (facts.blocked) {
    return blockSurface(facts.kind) === 'blank'
      ? { action: 'blank', reason: facts.blocked }
      : { action: 'channel', reason: facts.blocked };
  }
  // Block the mix context, not the video: the cover offers the standalone URL.
  if (facts.areas.mixPlaylists && facts.videoId && isMixWatchUrl(facts.href)) {
    return { action: 'blank', reason: { kind: 'mix', value: facts.videoId } };
  }
  const pending =
    PENDING_KINDS.has(facts.kind) &&
    facts.needsIdentity &&
    !facts.hasIdentity &&
    facts.waitedMs < IDENTITY_WAIT_MS;
  return pending ? { action: 'pending' } : { action: 'clear', resetIdentity: false };
}

export interface Evaluator {
  schedule(): void;
  onMutation(nodes: Element[]): void;
}

export function createEvaluator(deps: { store: Store; overlay: OverlayFeedback }): Evaluator {
  let lastIdentity: string | null = null;
  let watchedVideoId: string | null = null;
  let identityWaitStart = 0;

  function evaluateBlocking(): void {
    const snapshot = deps.store.getSnapshot();
    if (!snapshot) return;
    if (window.top !== window) return;
    const { state, compiled } = snapshot;

    const href = window.location.href;
    const parsed = parseYouTubeUrl(href);
    // A new video starts a new identity wait; the same video keeps its deadline.
    if ((parsed.videoId ?? null) !== watchedVideoId) {
      watchedVideoId = parsed.videoId ?? null;
      identityWaitStart = performance.now();
    }

    const entity = currentContext();
    const result = matchEntity(entity, compiled);
    const decision = decidePage({
      enabled: state.settings.enabled,
      kind: parsed.kind,
      path: window.location.pathname,
      href,
      areas: state.areas,
      videoId: parsed.videoId ?? null,
      blocked: result.blocked ? result.reason : null,
      needsIdentity: needsIdentity(compiled),
      hasIdentity: hasRequiredIdentity(entity, compiled),
      waitedMs: performance.now() - identityWaitStart,
    });
    lastIdentity = decision.action === 'clear' && decision.resetIdentity ? null : entityKey(entity);

    switch (decision.action) {
      case 'redirect':
        window.location.replace(YOUTUBE_HOME);
        return;
      case 'clear':
        deps.overlay.clear();
        return;
      case 'pending':
        deps.overlay.clearChannel();
        deps.overlay.requestBlank(true);
        recheck.schedule();
        return;
      case 'blank':
        deps.overlay.clearChannel();
        deps.overlay.requestBlank(true, decision.reason);
        return;
      case 'channel':
        deps.overlay.requestBlank(false);
        deps.overlay.showChannel({
          reason: decision.reason,
          name: entity.channelName,
          id: entity.channelId ?? (entity.handle ? `@${entity.handle}` : undefined),
        });
        return;
    }
  }

  const recheck = createCoalescer(() => evaluateBlocking(), { delayMs: HYDRATION_EVALUATE_MS });
  const mutationCheck = createCoalescer(() => evaluateBlocking());

  return {
    schedule() {
      evaluateBlocking();
      recheck.schedule();
    },
    onMutation(nodes) {
      const snapshot = deps.store.getSnapshot();
      if (!snapshot?.state.settings.enabled) return;
      if (window.top !== window) return;
      if (!SUPPORTED_KINDS.has(parseYouTubeUrl(window.location.href).kind)) return;
      if (!nodes.some(isRelevantNode)) return;
      if (entityKey(currentContext()) === lastIdentity) return;
      mutationCheck.schedule();
    },
  };
}
