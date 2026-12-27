import { t } from '../shared/i18n';
import type { Reason } from '../shared/reason';
import { reasonDetail } from '../shared/reason-copy';
import { h } from '../shared/ui';
import { parseYouTubeUrl } from '../shared/url';
import { deepQuery } from './dom';
import { buildActions, buildLogo, type Feedback, reasonKey } from './overlay-actions';
import type { PlaybackGuard, PlaybackLease } from './playback';

export const VIDEO_BLANK_CLASS = 'ytb-blank-player';
const PASSIVE_COVER_CLASS = 'ytb-blank-cover-passive';
const THUMBNAIL_ORIGIN = 'https://i.ytimg.com/vi';

const PLAYER_BOX_SELECTORS = [
  '#movie_player',
  '.html5-video-player',
  'video',
  '#player-container-inner',
  '#shorts-player',
  'ytd-shorts ytd-player',
  'ytd-reel-video-renderer[is-active] #player',
  '#shorts-container',
  '#player',
  'ytd-player',
];

export interface BlankCover {
  set(blanked: boolean, reason?: Reason): void;
  clear(): void;
}

function findPlayerBox(): HTMLElement | null {
  let fallback: HTMLElement | null = null;
  const consider = (found: HTMLElement | null): HTMLElement | null => {
    if (!found) return null;
    const rect = found.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return found;
    fallback ??= found;
    return null;
  };

  for (const selector of PLAYER_BOX_SELECTORS) {
    const found = consider(document.querySelector<HTMLElement>(selector));
    if (found) return found;
  }

  for (const selector of PLAYER_BOX_SELECTORS) {
    const found = consider(deepQuery<HTMLElement>(selector));
    if (found) return found;
  }

  return fallback;
}

export function createBlankCover(options: {
  guard: PlaybackGuard;
  feedback: Feedback;
}): BlankCover {
  const { guard, feedback } = options;

  let cover: HTMLElement | null = null;
  let observer: ResizeObserver | null = null;
  let findObserver: MutationObserver | null = null;
  let placeFrame = 0;
  let bodyFrame = 0;
  let playerBox: HTMLElement | null = null;
  let currentKey: string | null = null;
  let lease: PlaybackLease | null = null;
  let retryReason: Reason | undefined;
  let bypassVideo: string | null = null;

  function currentVideoKey(): string {
    return parseYouTubeUrl(window.location.href).videoId ?? window.location.href;
  }

  function thumbnailForPage(): string {
    const videoId = parseYouTubeUrl(window.location.href).videoId;
    return videoId ? `url("${THUMBNAIL_ORIGIN}/${videoId}/hqdefault.jpg")` : 'none';
  }

  function isSizedBox(box: HTMLElement | null): box is HTMLElement {
    if (!box) return false;
    const rect = box.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function resolvePlayerBox(): HTMLElement | null {
    if (playerBox?.isConnected && isSizedBox(playerBox)) return playerBox;
    playerBox = null;
    const found = findPlayerBox();
    if (isSizedBox(found)) playerBox = found;
    return found;
  }

  function place(): void {
    if (!cover) return;
    const box = resolvePlayerBox();
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    // Document coordinates: the cover scrolls with the player instead of
    // staying fixed over the content below it.
    cover.style.left = `${rect.left + window.scrollX}px`;
    cover.style.top = `${rect.top + window.scrollY}px`;
    cover.style.width = `${rect.width}px`;
    cover.style.height = `${rect.height}px`;
  }

  function schedulePlace(): void {
    if (placeFrame !== 0) return;
    placeFrame = requestAnimationFrame(() => {
      placeFrame = 0;
      place();
    });
  }

  function stopFindingPlayer(): void {
    findObserver?.disconnect();
    findObserver = null;
  }

  // An element can be inserted long after the cover, so keep watching the DOM
  // until a player box exists instead of giving up after a few frames.
  function watchForPlayer(): void {
    if (findObserver || !document.body || typeof MutationObserver === 'undefined') return;
    findObserver = new MutationObserver(() => {
      if (!cover) return;
      const box = resolvePlayerBox();
      if (!box) return;
      stopFindingPlayer();
      watchBox(box);
      place();
    });
    findObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'id', 'is-active'],
    });
  }

  function trackPlayerBox(attempts: number): void {
    if (!cover) return;
    const box = resolvePlayerBox();
    if (box) {
      stopFindingPlayer();
      watchBox(box);
      place();
    } else {
      watchForPlayer();
    }
    if (isSizedBox(box) || attempts <= 0) return;
    requestAnimationFrame(() => trackPlayerBox(attempts - 1));
  }

  function watchBox(target: HTMLElement | null = resolvePlayerBox()): void {
    observer?.disconnect();
    observer = null;
    if (!target || typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(() => place());
    observer.observe(target);
  }

  function resetCover(): void {
    document.documentElement.classList.remove(VIDEO_BLANK_CLASS);
    lease?.release();
    lease = null;
    window.removeEventListener('resize', schedulePlace, true);
    window.removeEventListener('scroll', schedulePlace, true);
    if (bodyFrame !== 0) {
      cancelAnimationFrame(bodyFrame);
      bodyFrame = 0;
    }
    if (placeFrame !== 0) {
      cancelAnimationFrame(placeFrame);
      placeFrame = 0;
    }
    stopFindingPlayer();
    observer?.disconnect();
    observer = null;
    playerBox = null;
    currentKey = null;
    retryReason = undefined;
    cover?.remove();
    cover = null;
  }

  function clear(): void {
    bypassVideo = null;
    resetCover();
  }

  // Dismisses the cover for this video without editing the block rules; the
  // evaluator can request the blank again on later mutations and it stays off.
  function watchAnyway(): void {
    bypassVideo = currentVideoKey();
    resetCover();
  }

  function renderContent(reason: Reason): void {
    cover?.replaceChildren(
      buildLogo('ytb-blank-logo'),
      h('h2', { className: 'ytb-blank-title', text: t('overlayTitle') }),
      h('p', { className: 'ytb-blank-detail', text: reasonDetail(reason) }),
      buildActions(reason, feedback, { onWatchAnyway: watchAnyway }),
    );
  }

  // document_start can run before <body> exists; the class already hides the
  // video, so retry until the cover has a host instead of waiting for `load`.
  function retryWhenBody(reason?: Reason): void {
    retryReason = reason;
    if (bodyFrame !== 0) return;
    bodyFrame = requestAnimationFrame(() => {
      bodyFrame = 0;
      if (document.body) set(true, retryReason);
      else retryWhenBody(retryReason);
    });
  }

  function set(blanked: boolean, reason?: Reason): void {
    if (!blanked) {
      clear();
      return;
    }

    if (bypassVideo !== null && bypassVideo === currentVideoKey()) {
      resetCover();
      return;
    }
    bypassVideo = null;
    document.documentElement.classList.add(VIDEO_BLANK_CLASS);

    // Re-resolve on every decision: in-page navigation can swap the active
    // player while the old element stays connected.
    playerBox = null;
    const key = reason ? reasonKey(reason) : null;
    const passive = parseYouTubeUrl(window.location.href).kind === 'shorts';
    if (cover) cover.classList.toggle(PASSIVE_COVER_CLASS, passive);
    if (cover?.isConnected && key !== null && currentKey === key) {
      // Same rule reason on a new video: refresh the thumbnail before returning.
      cover.style.setProperty('--ytb-thumbnail', thumbnailForPage());
      trackPlayerBox(10);
      return;
    }

    lease ??= guard.acquire();

    if (!document.body) {
      retryWhenBody(reason);
      return;
    }

    if (!cover?.isConnected) {
      cover = h('div', { className: 'ytb-blank-cover' });
      // The cover is the whole player, not the whole page; it is the first body
      // child so its buttons come before YouTube's controls in the tab order.
      cover.setAttribute('role', 'dialog');
      cover.setAttribute('aria-label', t('overlayTitle'));
      cover.classList.toggle(PASSIVE_COVER_CLASS, passive);
      document.body.prepend(cover);
      window.addEventListener('resize', schedulePlace, true);
      window.addEventListener('scroll', schedulePlace, true);
    }

    cover?.style.setProperty('--ytb-thumbnail', thumbnailForPage());
    if (reason) renderContent(reason);
    else cover?.replaceChildren();
    currentKey = key;
    trackPlayerBox(10);
  }

  return { set, clear };
}
