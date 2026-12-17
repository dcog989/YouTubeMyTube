import { createBatcher } from '../batch';
import { closestAcrossShadow, deepQuery, deepQueryAll, eventTarget } from '../dom';
import type { FilterEngine } from '../filter';
import type { OverlayFeedback } from '../overlay';
import type { Store } from '../store';
import type { ChannelCache } from './channel-cache';
import { type MenuContainer, parentContainer } from './container';
import { createInjector } from './inject';
import { createOwnerTracker } from './owner';
import {
  INJECTED_ATTR,
  MENU_ITEM_SELECTOR,
  MENU_POPUP_SELECTOR,
  MENU_TRIGGER_SELECTOR,
} from './selectors';
import { observeRoot, scanExisting } from './shadow';

export interface MenuInjector {
  init(): void;
}

export function createMenuInjector(deps: {
  store: Store;
  filter: FilterEngine;
  overlay: OverlayFeedback;
  channelCache: ChannelCache;
}): MenuInjector {
  const owners = createOwnerTracker();
  const injector = createInjector({ ...deps, owners });

  const batcher = createBatcher<Element>((nodes) => {
    if (!owners.isPossible()) return;
    const containers = new Set<MenuContainer>();
    for (const node of nodes) {
      const item = node.matches(MENU_ITEM_SELECTOR)
        ? node
        : deepQuery<Element>(MENU_ITEM_SELECTOR, node);
      const container = item ? parentContainer(item) : null;
      if (container) containers.add(container);
    }

    if (containers.size === 0) return;

    for (const container of containers) {
      if (container.isConnected) injector.inject(container);
    }
  });

  // YouTube reuses one popup for every three-dot menu, so the items injected for
  // the previous card are still there and no child is added to trigger a scan.
  // Refresh the popup's items for the card whose trigger was pressed or activated.
  function refreshTriggeredMenu(event: MouseEvent): void {
    const target = eventTarget(event);
    if (!target || !closestAcrossShadow(target, MENU_TRIGGER_SELECTOR)) return;
    // Only popups that already hold our items were injected before; leaving the
    // unrelated menus (account, guide) untouched.
    for (const popup of deepQueryAll(document, MENU_POPUP_SELECTOR)) {
      if (deepQuery(`[${INJECTED_ATTR}]`, popup)) batcher.add(popup);
    }
  }

  // The shared popup can reopen without re-stamping its rows: applying YouTube
  // search filters re-renders the cards but keeps one popup and its old items,
  // so no child is added and a popup without our rows would never get them.
  // Watch the popup's visibility to catch every open, whatever rendered it.
  function observePopupOpens(): void {
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        const popup = record.target;
        if (!(popup instanceof Element) || !popup.matches(MENU_POPUP_SELECTOR)) continue;
        if (popup.getAttribute('aria-hidden') === 'true') continue;
        batcher.add(popup);
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['aria-hidden'],
      subtree: true,
    });
  }

  function handleInjectedClick(event: MouseEvent): void {
    const target = eventTarget(event);
    if (!target) return;
    const item = closestAcrossShadow(target, `[${INJECTED_ATTR}]`);
    if (!item || !injector.owns(item)) return;
    event.preventDefault();
    event.stopPropagation();
    injector.activate(item);
  }

  function init(): void {
    if (window.top !== window) return;

    owners.init();
    // SPA navigation leaves the previous page's cards connected for a while;
    // a card pressed there must not own a menu on the new page.
    window.addEventListener('yt-navigate-finish', () => owners.reset());
    window.addEventListener('click', handleInjectedClick, true);
    window.addEventListener(
      'pointerdown',
      (event) => owners.track(event, (element) => batcher.add(element)),
      true,
    );
    // Keyboard activation fires a click without a pointerdown; track and refresh
    // it too.
    window.addEventListener(
      'click',
      (event) => owners.track(event, (element) => batcher.add(element)),
      true,
    );
    // After the owner tracker, so the refreshed items target this trigger's card.
    window.addEventListener('pointerdown', refreshTriggeredMenu, true);
    window.addEventListener('click', refreshTriggeredMenu, true);
    observePopupOpens();
    observeRoot(document.documentElement, (element) => batcher.add(element));
    scanExisting(document, MENU_ITEM_SELECTOR, (element) => batcher.add(element));
  }

  return { init };
}
