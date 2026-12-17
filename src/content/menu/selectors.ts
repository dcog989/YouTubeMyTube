export const MENU_ITEM_SELECTOR = [
  'ytd-menu-service-item-renderer',
  'yt-list-item-view-model',
  'ytm-menu-service-item-renderer',
  'ytm-menu-navigation-item-renderer',
  'ytm-toggle-menu-service-item-renderer',
].join(',');

export const MENU_HOST_SELECTOR = [
  'ytd-watch-metadata',
  'ytd-video-primary-info-renderer',
  'ytd-video-owner-renderer',
  'ytm-slim-video-metadata-section-renderer',
].join(',');

export const MENU_TRIGGER_SELECTOR = [
  'ytd-menu-renderer',
  'yt-button-shape',
  'yt-icon-button',
  'ytm-menu-renderer',
  '[aria-haspopup]',
].join(',');

// Narrower than MENU_TRIGGER_SELECTOR: plain buttons and icon buttons can carry
// aria-expanded for unrelated controls (for example "Show more").
export const MENU_EXPANDED_TRIGGER_SELECTOR = [
  'ytd-menu-renderer',
  'ytm-menu-renderer',
  '[aria-haspopup]',
].join(',');

export const NON_MENU_SELECTOR = [
  'ytd-add-to-playlist-renderer',
  'ytd-playlist-add-to-option-renderer',
  'ytd-compact-link-renderer',
].join(',');

export const MENU_POPUP_SELECTOR = [
  'tp-yt-iron-dropdown',
  'ytd-menu-popup-renderer',
  'ytd-multi-page-menu-renderer',
  'ytm-bottom-sheet-renderer',
  'yt-sheet-view-model',
  'yt-contextual-sheet-layout',
].join(',');

export const INJECTED_ATTR = 'data-ytb-menu-item';
