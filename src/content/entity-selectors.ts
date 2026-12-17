export const END_SCREEN_SELECTOR = '.ytp-videowall-still, .ytp-modern-videowall-still';
export const END_SCREEN_TITLE_SELECTOR =
  '.ytp-videowall-still-info-title, .ytp-modern-videowall-still-info-title';
export const END_SCREEN_AUTHOR_SELECTOR =
  '.ytp-videowall-still-info-author, .ytp-modern-videowall-still-info-author';

const ITEM_SELECTORS = [
  'ytd-rich-item-renderer',
  'ytd-video-renderer',
  'ytd-grid-video-renderer',
  'ytd-compact-video-renderer',
  'ytd-playlist-video-renderer',
  'ytd-playlist-panel-video-renderer',
  'ytd-playlist-renderer',
  'ytd-compact-playlist-renderer',
  'ytd-grid-playlist-renderer',
  'ytd-radio-renderer',
  'ytd-compact-radio-renderer',
  'ytd-reel-item-renderer',
  'ytd-reel-video-renderer',
  'ytd-reel-video-renderer-cow',
  'ytd-channel-renderer',
  'ytd-grid-channel-renderer',
  'ytd-compact-channel-renderer',
  'ytd-movie-renderer',
  'ytd-compact-movie-renderer',
  'ytd-grid-movie-renderer',
  'yt-lockup-view-model',
  'ytm-video-with-context-renderer',
  'ytm-compact-video-renderer',
  'ytm-video-renderer',
  'ytm-reel-item-renderer',
  'ytm-shorts-lockup-view-model',
  'ytm-shorts-lockup-view-model-v2',
  'ytm-channel-renderer',
  'ytm-compact-channel-renderer',
  'ytm-compact-playlist-renderer',
  END_SCREEN_SELECTOR,
];

export const NESTED_CARD_SELECTOR = [
  'yt-lockup-view-model',
  'ytm-shorts-lockup-view-model',
  'ytm-shorts-lockup-view-model-v2',
].join(',');

const COMMENT_SELECTORS = [
  'ytd-comment-thread-renderer',
  'ytd-comment-view-model',
  'ytd-comment-renderer',
  'yt-comment-view-model',
  'ytm-comment-thread-renderer',
  'ytm-comment-renderer',
];

export const TITLE_SELECTORS = [
  '#video-title',
  '#video-title-link',
  'a#video-title',
  '.yt-lockup-metadata-view-model__title',
  '.ytLockupMetadataViewModelTitle',
  '.shortsLockupViewModelHostMetadataTitle',
  END_SCREEN_TITLE_SELECTOR,
  'a[href*="/watch"]',
  'h3 a',
];

export const PAGE_TITLE_SELECTORS = [
  'ytd-watch-metadata #title h1 yt-formatted-string',
  'ytd-watch-metadata #title h1',
  'h1.ytd-watch-metadata yt-formatted-string',
  'h1.ytd-watch-metadata',
  'ytm-slim-video-metadata-renderer h2',
  ':is(ytd-reel-video-renderer, ytd-reel-video-renderer-cow)[is-active] #video-title',
  ':is(ytd-reel-video-renderer, ytd-reel-video-renderer-cow)[is-active] yt-formatted-string',
  ':is(ytd-reel-video-renderer, ytd-reel-video-renderer-cow) h1.ytShortsVideoTitleViewModelShortsVideoTitle',
];

export const PAGE_TITLE_SCOPE_SELECTOR = PAGE_TITLE_SELECTORS.join(',');

export const OWNER_SCOPES = [
  '#owner',
  'ytd-watch-metadata #owner',
  'ytd-video-owner-renderer',
  '#upload-info',
  'ytm-slim-owner-renderer',
  'ytm-video-owner-renderer',
  'ytd-watch-metadata',
  'ytd-video-primary-info-renderer',
  'ytd-reel-video-renderer:has(#shorts-player)',
  'ytd-reel-video-renderer-cow:has(#shorts-player)',
];

export const OWNER_SCOPE_SELECTOR = OWNER_SCOPES.join(',');

export const CHANNEL_LINK_SELECTORS = [
  'ytd-channel-name a[href]',
  '#channel-name a[href]',
  '#avatar-link[href]',
  'a[href^="/@"]',
  'a[href^="/channel/"]',
  'link[itemprop="url"][href]',
  'link[href^="/@"]',
  'link[href^="/channel/"]',
  'a[href]',
  'link[href]',
];

export const CHANNEL_PAGE_NAME_SELECTORS = [
  '#channel-name #text',
  '#channel-name yt-formatted-string',
  'ytd-channel-name #text',
  'ytd-channel-name yt-formatted-string',
  'yt-channel-name',
];

export const CHANNEL_HEADER_SELECTORS = [
  'ytd-channel-header-renderer',
  'ytd-c4-tabbed-header-renderer',
  '#channel-header',
  '#channel-header-container',
];

export const CHANNEL_HEADER_SCOPE_SELECTOR = CHANNEL_HEADER_SELECTORS.join(',');

const METADATA_TEXT_SELECTORS = [
  '.yt-content-metadata-view-model__metadata-text',
  '.ytContentMetadataViewModelMetadataText',
  '.ytAttributedStringHost',
  '.yt-core-attributed-string',
];

export const METADATA_SELECTOR = METADATA_TEXT_SELECTORS.join(',');

// YouTube serves both the original renderer and the newer carousel element.
export const REEL_SELECTOR = 'ytd-reel-video-renderer, ytd-reel-video-renderer-cow';

// The current Shorts layout drops the [is-active] attribute; the player element
// lives inside the active reel.
export const ACTIVE_REEL_SELECTOR = [
  'ytd-reel-video-renderer[is-active]',
  'ytd-reel-video-renderer:has(#shorts-player)',
  'ytd-reel-video-renderer-cow[is-active]',
  'ytd-reel-video-renderer-cow:has(#shorts-player)',
].join(', ');

export const CARD_SELECTOR = ITEM_SELECTORS.join(',');
export const COMMENT_SELECTOR = COMMENT_SELECTORS.join(',');
export const HIDDEN_CLASS = 'ytb-hidden';
