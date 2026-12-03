import { t } from '../shared/i18n';
import { reasonDetail } from '../shared/reason-copy';
import { h } from '../shared/ui';
import {
  buildActions,
  buildLogo,
  type ChannelOverlayInfo,
  type Feedback,
  reasonKey,
} from './overlay-actions';
import type { PlaybackGuard, PlaybackLease } from './playback';

const OVERLAY_CLASS = 'ytb-block-overlay';

export interface ChannelOverlay {
  show(info: ChannelOverlayInfo): void;
  clear(): void;
}

export function createChannelOverlay(options: {
  guard: PlaybackGuard;
  feedback: Feedback;
}): ChannelOverlay {
  const { guard, feedback } = options;
  let overlay: HTMLElement | null = null;
  let currentKey = '';
  let lease: PlaybackLease | null = null;
  let inertHost: HTMLElement | null = null;

  // The overlay is a sibling of the app root, so making the app inert leaves
  // the overlay's buttons as the only focusable content.
  function appHost(): HTMLElement | null {
    return document.querySelector<HTMLElement>('ytd-app, ytm-app');
  }

  function setInert(): void {
    const host = appHost();
    if (inertHost && inertHost !== host) inertHost.removeAttribute('inert');
    inertHost = host;
    host?.setAttribute('inert', '');
  }

  function clearInert(): void {
    inertHost?.removeAttribute('inert');
    inertHost = null;
  }

  function clear(): void {
    lease?.release();
    lease = null;
    overlay?.remove();
    overlay = null;
    currentKey = '';
    clearInert();
  }

  function channelLabel(info: ChannelOverlayInfo): string {
    const name = info.name?.trim() ?? '';
    const id = info.id?.trim() ?? '';
    if (name && id) return `${name} (${id})`;
    return name || id;
  }

  function build(info: ChannelOverlayInfo): HTMLElement {
    const root = h('div', { className: OVERLAY_CLASS });
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', t('overlayTitle'));
    const channel = channelLabel(info);

    root.append(buildLogo('ytb-block-logo'));
    root.append(h('h2', { className: 'ytb-block-title', text: t('overlayTitle') }));
    if (channel) root.append(h('p', { className: 'ytb-block-channel', text: channel }));
    root.append(
      h('p', { className: 'ytb-block-detail', text: reasonDetail(info.reason) }),
      buildActions(info.reason, feedback),
    );
    return root;
  }

  function show(info: ChannelOverlayInfo): void {
    const host = document.body;
    if (!host) return;

    const key = `${reasonKey(info.reason)}|${info.name ?? ''}|${info.id ?? ''}`;
    if (overlay && currentKey === key && overlay.isConnected) {
      setInert();
      return;
    }
    clear();

    lease = guard.acquire();

    const root = build(info);
    host.appendChild(root);
    overlay = root;
    currentKey = key;
    setInert();
    const action =
      root.querySelector<HTMLButtonElement>('.ytb-block-remove') ??
      root.querySelector<HTMLButtonElement>('.ytb-block-home');
    action?.focus();
  }

  return { show, clear };
}
