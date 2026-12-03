import { CONTEXT_REQUEST } from '../shared/constants';
import { defaultState } from '../shared/defaults';
import { normalizeState } from '../shared/normalize';
import { onRuntimeMessage } from '../shared/runtime';
import { onLocalStorageChanged, readState, readStateConfirmed } from '../shared/state';
import type { BlockerState } from '../shared/types';
import { parseYouTubeUrl } from '../shared/url';
import { applyAreas } from './apply-areas';
import { VIDEO_BLANK_CLASS } from './blank-cover';
import { forEachShadowRoot, hasAncestorIn } from './dom';
import { currentContext } from './entity';
import { createEvaluator, PENDING_KINDS } from './evaluate';
import { createFilterEngine } from './filter';
import { createMenuInjector } from './menu';
import { createChannelCache } from './menu/channel-cache';
import { type ElementChange, onElementChanges } from './observer';
import { createOverlayFeedback } from './overlay';
import { createPlaybackGuard } from './playback';
import { applyDecision, store } from './store';

// Delay re-reads after startup so a backend that answered with defaults at init
// (a read that stayed empty, or a seed that has not landed yet) self-corrects
// without needing a navigation or a storage write.
const SETTLE_REFRESH_MS = [3000, 10000];

async function init(): Promise<void> {
  // Hide the player before storage responds and again on SPA navigation; the
  // evaluator releases it once a final decision is possible, so a blocked video
  // never reaches the screen. Music has no player microdata to decide from, so
  // it would stay hidden.
  const onMusic = window.location.hostname === 'music.youtube.com';

  function hidePendingPlayer(): void {
    if (onMusic) return;
    const snapshot = store.getSnapshot();
    // Before storage answers there is no snapshot yet, so the cover is applied.
    if (snapshot && !snapshot.state.settings.enabled) return;
    if (!PENDING_KINDS.has(parseYouTubeUrl(window.location.href).kind)) return;
    document.documentElement.classList.add(VIDEO_BLANK_CLASS);
  }

  hidePendingPlayer();

  const guard = createPlaybackGuard();
  const overlay = createOverlayFeedback(guard, (state) => applyState(state));
  const channelCache = createChannelCache();
  const evaluator = createEvaluator({ store, overlay });
  const filter = createFilterEngine({ store, channelCache, evaluate: () => evaluator.schedule() });
  const menu = createMenuInjector({ store, filter, overlay, channelCache, applyState });

  let changeCount = 0;

  function applyState(next: BlockerState): void {
    const previous = store.getSnapshot();
    const decision = applyDecision(previous?.state ?? null, next);
    if (previous && !decision.rescans) return;
    store.setState(next, previous && decision.rulesEqual ? previous.compiled : undefined);
    applyAreas(store);
    if (decision.refilter) filter.rescan();
    else evaluator.schedule();
  }

  // Re-read state from storage so a transiently empty startup read cannot leave
  // the tab filtering with defaults for its whole (SPA) lifetime. A failed read
  // keeps the current snapshot, and a storage change that lands mid-read wins.
  async function refresh(): Promise<void> {
    const start = changeCount;
    let next: BlockerState | undefined;
    try {
      next = await readState();
    } catch {
      return;
    }
    if (!next || changeCount !== start) return;
    applyState(next);
  }

  function handleChange({ added, changed }: ElementChange): void {
    const nodes = [...added, ...changed];
    for (const node of nodes) filter.schedule(node);
    const roots = new Set(added);
    for (const node of added) {
      if (hasAncestorIn(node, roots)) continue;
      forEachShadowRoot(node, (shadow) => {
        onElementChanges(shadow, handleChange);
      });
    }
    evaluator.onMutation(nodes);
  }

  onElementChanges(document.documentElement, handleChange);

  onRuntimeMessage((message, sender, sendResponse) => {
    if (sender.id !== browser.runtime.id) return;
    if (!message || typeof message !== 'object') return;
    if ((message as { type?: unknown }).type !== CONTEXT_REQUEST) return;
    sendResponse(currentContext());
  });

  onLocalStorageChanged((value) => {
    changeCount += 1;
    applyState(normalizeState(value));
  });

  // Firefox can resolve the first read empty while the storage backend is still
  // starting, and taking that as defaults would release the startup cover.
  const start = changeCount;
  let initial = defaultState();
  try {
    initial = (await readStateConfirmed()) ?? initial;
  } catch {
    // The storage API can be unavailable during startup; the settle reads retry.
  }
  if (changeCount === start) applyState(initial);

  menu.init();
  for (const delay of SETTLE_REFRESH_MS) window.setTimeout(() => void refresh(), delay);
  window.addEventListener('load', () => {
    void refresh();
  });
  // Start hiding before YouTube swaps the player for the new page, so a blocked
  // video reached in-app never plays into the first evaluation.
  window.addEventListener('yt-navigate-start', hidePendingPlayer);
  window.addEventListener('yt-navigate-finish', () => {
    // SPA navigation changes the page identity without a network request, so
    // neither DNR nor the mutation observer re-decides the block.
    evaluator.schedule();
    void refresh();
  });
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refresh();
  });
  window.addEventListener('popstate', () => {
    hidePendingPlayer();
    filter.rescan();
  });
}

void init();
