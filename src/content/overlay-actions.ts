import { YOUTUBE_HOME } from '../shared/constants';
import { t } from '../shared/i18n';
import { entityUrlForReason } from '../shared/navigation';
import type { Reason } from '../shared/reason';
import { unblockReason } from '../shared/rules-service';
import { getRuntimeUrl, requestOpenOptionsPage } from '../shared/runtime';
import type { BlockerState } from '../shared/types';
import { h } from '../shared/ui';
import { ruleRefForReason } from '../shared/unblock';

const LOGO_PATH = 'assets/icons/128.png';

export interface ChannelOverlayInfo {
  reason: Reason;
  name?: string;
  id?: string;
}

export interface Feedback {
  clear(): void;
  apply(state: BlockerState): void;
}

export interface ActionOptions {
  onWatchAnyway?: () => void;
}

export function reasonKey(reason: Reason): string {
  return `${reason.kind}\u0000${reason.value}\u0000${reason.filter ?? ''}`;
}

export function buildLogo(className: string): HTMLImageElement {
  return h('img', { className, src: getRuntimeUrl(LOGO_PATH), alt: '' });
}

export function buildActions(
  reason: Reason,
  feedback: Feedback,
  options: ActionOptions = {},
): HTMLElement {
  const actions = h('div', { className: 'ytb-block-actions' });

  const ref = ruleRefForReason(reason);
  const standaloneUrl = reason.kind === 'mix' ? entityUrlForReason(reason) : null;

  if (ref) {
    const remove = h('button', {
      type: 'button',
      className: 'ytb-block-btn ytb-block-btn-primary ytb-block-remove',
      text: t('removeFromBlocklist'),
    });
    remove.addEventListener('click', () => {
      void (async () => {
        // A failed or no-op removal must not reveal content that is still blocked.
        const saved = await unblockReason(reason);
        if (!saved) return;
        // The worker returned the stored state; apply it here so the cover clears
        // even when the storage echo is late or never arrives. The rescan shows
        // the remaining block when another rule still matches.
        feedback.apply(saved);
      })();
    });
    actions.append(remove);
  } else if (standaloneUrl) {
    const play = h('button', {
      type: 'button',
      className: 'ytb-block-btn ytb-block-btn-primary ytb-block-play',
      text: t('playWithoutMix'),
    });
    play.addEventListener('click', () => {
      window.location.href = standaloneUrl;
    });
    actions.append(play);
  } else {
    // A filter match carries no removable rule: the matched value is not the
    // filter line. Point the user at the settings that own the filter.
    const settings = h('button', {
      type: 'button',
      className: 'ytb-block-btn ytb-block-settings',
      text: t('popupSettings'),
    });
    settings.addEventListener('click', requestOpenOptionsPage);
    actions.append(h('p', { className: 'ytb-block-hint', text: t('filterBlockedHint') }), settings);
  }

  if (options.onWatchAnyway) {
    const watch = h('button', {
      type: 'button',
      className: 'ytb-block-btn ytb-block-anyway',
      text: t('watchAnyway'),
    });
    watch.addEventListener('click', options.onWatchAnyway);
    actions.append(watch);
  }

  const home = h('button', {
    type: 'button',
    className: 'ytb-block-btn ytb-block-home',
    text: t('youtubeHome'),
  });
  home.addEventListener('click', () => {
    window.location.href = YOUTUBE_HOME;
  });

  actions.append(home);
  return actions;
}
