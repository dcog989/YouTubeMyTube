import { blockChannel, blockVideo, unblockChannel, unblockVideo } from '../../shared/rules-service';
import { getRuntimeUrl } from '../../shared/runtime';
import type { BlockerState, Entity } from '../../shared/types';
import { h } from '../../shared/ui';
import { parseYouTubeUrl } from '../../shared/url';
import { closestAcrossShadow, deepQueryAll } from '../dom';
import { cardEntity, currentContext } from '../entity';
import { ACTIVE_REEL_SELECTOR, CARD_SELECTOR, COMMENT_SELECTOR } from '../entity-selectors';
import type { FilterEngine } from '../filter';
import type { OverlayFeedback } from '../overlay';
import type { Store } from '../store';
import { actionsFor, type MenuAction, matchingAction } from './actions';
import { type ChannelCache, withCachedChannel } from './channel-cache';
import {
  containerStart,
  type MenuContainer,
  menuItemHost,
  moveToEnd,
  parentContainer,
  popupOf,
} from './container';
import type { OwnerTracker } from './owner';
import { INJECTED_ATTR, MENU_ITEM_SELECTOR, NON_MENU_SELECTOR } from './selectors';

interface ItemState {
  action: MenuAction;
  owner: Element;
}

// Label elements inside a menu row; the row box itself only inherits the popup's
// font, so its computed size says nothing about how the label reads.
const LABEL_SAMPLE_SELECTOR = 'yt-formatted-string, .yt-core-attributed-string, #text, span';
const MIN_FONT_PX = 14;
const MAX_FONT_PX = 18;
const ICON_PATH = 'assets/icons/48.png';

// Row layout and icon sizing live inline so they also apply inside shadow roots,
// where content.css cannot reach.
const ROW_STYLE: Partial<CSSStyleDeclaration> = {
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  width: '100%',
  minHeight: '40px',
  padding: '0 16px',
  color: 'inherit',
  font: 'inherit',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  pointerEvents: 'auto',
};
const ICON_STYLE: Partial<CSSStyleDeclaration> = {
  flex: 'none',
  width: '24px',
  height: '24px',
  marginInlineEnd: '16px',
  objectFit: 'contain',
};
const SHADOW_HOVER_CSS =
  '.ytb-menu-item:hover, .ytb-menu-item:focus-visible { background-color: var(--yt-spec-10-percent-layer, rgba(128, 128, 128, 0.2)); }';

interface MenuItemStyle {
  fontSize: string;
  lineHeight: string;
  color: string;
}

function hasDirectText(element: Element): boolean {
  for (const child of element.childNodes) {
    if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim()) return true;
  }
  return false;
}

function createIcon(): HTMLImageElement {
  return h('img', {
    className: 'ytb-menu-item-icon',
    src: getRuntimeUrl(ICON_PATH),
    alt: '',
    style: ICON_STYLE,
  });
}

function ensureShadowHoverStyle(host: MenuContainer): void {
  const root = host.getRootNode();
  if (!(root instanceof ShadowRoot) || root.querySelector('style[data-ytb-menu-style]')) return;
  const style = document.createElement('style');
  style.setAttribute('data-ytb-menu-style', '');
  style.textContent = SHADOW_HOVER_CSS;
  root.append(style);
}

export interface Injector {
  inject(container: MenuContainer): void;
  activate(item: Element): void;
  owns(item: Element): boolean;
}

export function createInjector(deps: {
  store: Store;
  filter: FilterEngine;
  overlay: OverlayFeedback;
  owners: OwnerTracker;
  channelCache: ChannelCache;
}): Injector {
  const itemState = new WeakMap<Element, ItemState>();
  const { channelCache } = deps;

  function currentState(): BlockerState | null {
    return deps.store.getSnapshot()?.state ?? null;
  }

  function pendingActions(entity: Entity): MenuAction[] {
    const state = currentState();
    if (!state) return [];
    return actionsFor(entity, state.rules);
  }

  // The active Shorts reel is a card, but its video id exists only in the URL;
  // a card read would miss it and offer no video action.
  function entityFor(owner: Element): Entity {
    const entity =
      owner.matches(CARD_SELECTOR) && !owner.matches(ACTIVE_REEL_SELECTOR)
        ? cardEntity(owner)
        : currentContext();
    return withCachedChannel(channelCache, entity);
  }

  // Refreshing the menu must not re-run the filter: if the resolved channel is
  // already blocked, hiding the card here takes the menu and its Block video
  // action down with it before the user can pick anything.
  function requestChannel(videoId: string, container: MenuContainer): void {
    const pending = channelCache.request(videoId);
    if (!pending) return;
    void pending.finally(() => {
      if (container.isConnected) inject(container);
    });
  }

  function ownerForItem(item: Element): Element | null {
    const container = parentContainer(item);
    return container ? deps.owners.resolve(container) : null;
  }

  function liveActionFor(item: Element): MenuAction | null {
    const stored = itemState.get(item)?.action;
    if (!stored) return null;
    const state = currentState();
    if (!state) return stored;
    // A row whose menu no longer resolves an owner belongs to an earlier menu;
    // acting on the owner stored when it was created would hit the wrong entity.
    const owner = ownerForItem(item);
    if (!owner) return null;
    const fresh = actionsFor(entityFor(owner), state.rules);
    // Another tab may have flipped the block since the label was drawn; acting
    // on the fresh mode would do the opposite of what the item says.
    return matchingAction(stored, fresh);
  }

  function activateItem(item: Element): void {
    const action = liveActionFor(item);
    if (!action) {
      close();
      return;
    }
    const owner = ownerForItem(item) ?? undefined;
    void applyAction(action, owner);
  }

  // The dropdown's own font and colour are not the rows': YouTube styles the
  // label, not the popup, so measure a label and reuse its size, line height
  // and colour.
  function itemStyle(scope: Element): MenuItemStyle | null {
    let best: Element | null = null;
    let bestSize = 0;
    for (const row of deepQueryAll(scope, MENU_ITEM_SELECTOR)) {
      for (const label of deepQueryAll(row, LABEL_SAMPLE_SELECTOR)) {
        if (!hasDirectText(label)) continue;
        const size = Number.parseFloat(getComputedStyle(label).fontSize) || 0;
        if (size > bestSize) {
          bestSize = size;
          best = label;
        }
      }
    }
    if (!best) return null;
    const style = getComputedStyle(best);
    const size = Math.min(Math.max(bestSize, MIN_FONT_PX), MAX_FONT_PX);
    return {
      fontSize: `${size}px`,
      lineHeight: style.lineHeight,
      color: style.color,
    };
  }

  function createItem(
    action: MenuAction,
    owner: Element,
    style: MenuItemStyle | null,
  ): HTMLElement {
    const item = h('div', {
      className: 'ytb-menu-item',
      [INJECTED_ATTR]: '',
      role: 'menuitem',
      tabIndex: 0,
      style: ROW_STYLE,
    });
    if (style) {
      item.style.fontSize = style.fontSize;
      item.style.lineHeight = style.lineHeight;
      item.style.color = style.color;
    }

    const label = h('span', { className: 'ytb-menu-item-label', text: action.label });
    item.append(createIcon(), label);
    item.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
      event.preventDefault();
      event.stopPropagation();
      activateItem(item);
    });
    itemState.set(item, { action, owner });
    return item;
  }

  function ownedItems(scope: Element, owner: Element): Element[] {
    return deepQueryAll(scope, `[${INJECTED_ATTR}]`).filter(
      (item) => itemState.get(item)?.owner === owner,
    );
  }

  function actionsMatch(owned: Element[], actions: MenuAction[]): boolean {
    if (owned.length !== actions.length) return false;
    return owned.every((item, index) => {
      const stored = itemState.get(item)?.action;
      const action = actions[index];
      if (!stored || !action) return false;
      return stored.kind === action.kind && stored.label === action.label;
    });
  }

  function clearInjected(scope: Element): void {
    for (const existing of deepQueryAll(scope, `[${INJECTED_ATTR}]`)) existing.remove();
  }

  function inject(container: MenuContainer): void {
    const start = containerStart(container);
    if (!start?.isConnected) return;

    const scope = popupOf(container) ?? start;

    // Rows stay in the popup YouTube reuses for every menu. When this menu is
    // not one we may extend, drop them: a stored row would act on the card it
    // was created for instead of this menu's entity.
    if (
      !currentState()?.settings.enabled ||
      closestAcrossShadow(start, COMMENT_SELECTOR) ||
      closestAcrossShadow(start, NON_MENU_SELECTOR)
    ) {
      clearInjected(scope);
      return;
    }

    const owner = deps.owners.resolve(container);
    if (!owner) {
      clearInjected(scope);
      return;
    }

    const host = menuItemHost(scope, container);

    for (const existing of deepQueryAll(scope, `[${INJECTED_ATTR}]`)) {
      if (itemState.get(existing)?.owner !== owner) existing.remove();
    }

    const entity = entityFor(owner);
    if (entity.videoId && !entity.channelId && !entity.handle) {
      requestChannel(entity.videoId, container);
    }

    const actions = pendingActions(entity);
    const owned = ownedItems(scope, owner);
    if (actions.length === 0) {
      for (const item of owned) item.remove();
      return;
    }
    if (owned.length > 0 && actionsMatch(owned, actions)) {
      moveToEnd(host, owned);
      return;
    }
    for (const item of owned) item.remove();

    ensureShadowHoverStyle(host);
    const style = itemStyle(scope);
    for (const action of actions) {
      host.appendChild(createItem(action, owner, style));
    }
  }

  function close(): void {
    deps.owners.reset();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }

  function applyVisibility(action: MenuAction, owner: Element | undefined): void {
    const card = owner instanceof HTMLElement && owner.matches(CARD_SELECTOR) ? owner : null;
    const isCurrentVideo =
      action.kind === 'video' && parseYouTubeUrl(window.location.href).videoId === action.entry.id;

    if (action.mode === 'block') {
      if (card) {
        deps.filter.hide(card);
      } else if (isCurrentVideo) {
        deps.overlay.requestBlank(true, { kind: 'video', value: action.entry.id });
      }
      return;
    }

    if (card) {
      deps.filter.show(card);
    } else if (isCurrentVideo) {
      deps.overlay.requestBlank(false);
    }
  }

  function persistAction(action: MenuAction): Promise<BlockerState | null> {
    if (action.kind === 'video') {
      return action.mode === 'unblock' ? unblockVideo(action.entry.id) : blockVideo(action.entry);
    }
    return action.mode === 'unblock'
      ? unblockChannel({
          id: action.entry.id,
          handle: action.entry.handle,
          name: action.entry.name,
        })
      : blockChannel(action.entry);
  }

  async function applyAction(action: MenuAction, owner: Element | undefined): Promise<void> {
    applyVisibility(action, owner);
    // The storage echo applies the new state to the store, the area classes and
    // the page. Applying the worker's response here could overwrite a newer
    // state another tab wrote in between.
    if (!(await persistAction(action))) deps.filter.rescan();
    close();
  }

  return {
    inject,
    activate: activateItem,
    owns: (item) => itemState.has(item),
  };
}
