import type { Entity, ParsedUrl } from '../shared/types';
import { normalizeHandle, parseYouTubeUrl } from '../shared/url';
import { closestAcrossShadow, forEachShadowRoot, shadowRootsWithin } from './dom';
import {
  ACTIVE_REEL_SELECTOR,
  CHANNEL_HEADER_SCOPE_SELECTOR,
  CHANNEL_LINK_SELECTORS,
  CHANNEL_PAGE_NAME_SELECTORS,
  END_SCREEN_AUTHOR_SELECTOR,
  METADATA_SELECTOR,
  OWNER_SCOPE_SELECTOR,
  OWNER_SCOPES,
  PAGE_TITLE_SCOPE_SELECTOR,
  PAGE_TITLE_SELECTORS,
  TITLE_SELECTORS,
} from './entity-selectors';

function textOf(element: Element | null): string {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function firstText(element: ParentNode, selectors: string[]): string {
  for (const selector of selectors) {
    const value = textOf(element.querySelector(selector));
    if (value) return value;
  }
  return '';
}

const NON_CHANNEL_METADATA =
  /^(?:(?:no|\d[\d.,]*\s*[KMB]?)\s+views?|\d+\s*(?:second|minute|hour|day|week|month|year)s?\s+ago|[\d.,]+\s*[KMB]?)$/i;
const CHANNEL_HREF = /\/(?:channel\/|@)/;

// Identity of what a node or page currently shows; callers skip re-evaluating
// when it is unchanged. Keep empty slots so fields cannot shift into each other.
export function entityKey(entity: Entity): string {
  const parts = [
    entity.videoId ?? '',
    entity.channelId ?? '',
    entity.handle ?? '',
    entity.channelName ?? '',
    entity.title ?? '',
    entity.commentAuthor ?? '',
    entity.commentContent ?? '',
    // The channel lookup only runs for Shorts cards, so a card whose link
    // changes to a Shorts link must not keep its old key.
    entity.isShorts ? '1' : '',
  ];
  return parts.some(Boolean) ? parts.join('\u0000') : '';
}

function firstChannelText(candidates: ArrayLike<Element>): string {
  for (const candidate of Array.from(candidates)) {
    const value = textOf(candidate);
    if (value && !NON_CHANNEL_METADATA.test(value)) return value;
  }
  return '';
}

function metadataValue(root: ParentNode): string {
  const direct = firstChannelText(root.querySelectorAll(METADATA_SELECTOR));
  if (direct) return direct;

  let found = '';
  forEachShadowRoot(root, (shadow) => {
    found = firstChannelText(shadow.querySelectorAll(METADATA_SELECTOR));
    return found === '';
  });
  return found;
}

function lockupChannelName(card: Element): string {
  const model = card.querySelector('yt-content-metadata-view-model');
  return model ? metadataValue(model) : '';
}

// The end-screen still names the channel as "Channel • views"; some channels
// show their @handle instead of a display name.
function endScreenChannel(card: Element): { name: string; handle: string } {
  const author = textOf(card.querySelector(END_SCREEN_AUTHOR_SELECTOR)).split('•')[0]?.trim() ?? '';
  if (author.startsWith('@')) return { name: '', handle: normalizeHandle(author) };
  return { name: author, handle: '' };
}

function titleOf(card: Element, roots: () => ShadowRoot[]): string {
  const titled = card.querySelector('a[title]');
  const attr = titled?.getAttribute('title')?.trim();
  if (attr) return attr;
  for (const selector of TITLE_SELECTORS) {
    const direct = textOf(card.querySelector(selector));
    if (direct) return direct;
    for (const root of roots()) {
      const value = textOf(root.querySelector(selector));
      if (value) return value;
    }
  }
  return '';
}

function applyParsed(entity: Entity, parsed: ParsedUrl): void {
  if (parsed.videoId && !entity.videoId) entity.videoId = parsed.videoId;
  if (parsed.channelId && !entity.channelId) entity.channelId = parsed.channelId;
  if (parsed.handle && !entity.handle) entity.handle = parsed.handle;
}

// The watch page carries the video and channel as schema.org microdata, which
// the parser reaches before the player DOM exists. The identifier keeps SPA
// navigation's stale data from being trusted.
function applyPageMetadata(entity: Entity): void {
  const identifier = document.querySelector('meta[itemprop="identifier"]')?.getAttribute('content');
  if (!entity.videoId || identifier?.trim() !== entity.videoId) return;

  const author = document.querySelector('span[itemprop="author"]');
  const href = author?.querySelector('link[itemprop="url"]')?.getAttribute('href');
  if (href) applyParsed(entity, parseYouTubeUrl(href));
  const name = author
    ?.querySelector('link[itemprop="name"], meta[itemprop="name"]')
    ?.getAttribute('content')
    ?.trim();
  if (name && !entity.channelName) entity.channelName = name;

  // The first schema.org name outside the author block is the video title;
  // unlike document.title it does not briefly turn into the site name during
  // YouTube's re-render.
  const titleMeta = Array.from(document.querySelectorAll('meta[itemprop="name"]')).find(
    (meta) => !author?.contains(meta),
  );
  const title = titleMeta?.getAttribute('content')?.trim();
  if (title && !entity.title) entity.title = title;
}

function applyAnchor(entity: Entity, anchor: HTMLAnchorElement): void {
  const href = anchor.getAttribute('href') ?? '';
  if (href.includes('/shorts/')) entity.isShorts = true;
  if (entity.videoId && !CHANNEL_HREF.test(href)) return;
  const parsed = parseYouTubeUrl(href);
  applyParsed(entity, parsed);
  // The channel anchor's own text is the display name in every UI language.
  if (!entity.channelName && (parsed.channelId || parsed.handle)) {
    const name = textOf(anchor);
    if (name) entity.channelName = name;
  }
}

function hasChannelIdentity(entity: Entity): boolean {
  return Boolean(entity.channelId || entity.handle);
}

// The avatar link carries the identity but no text and can precede the link
// that names the channel, so stop only once both are known.
function applyAnchors(entity: Entity, anchors: ArrayLike<HTMLAnchorElement>): void {
  for (const anchor of Array.from(anchors)) {
    applyAnchor(entity, anchor);
    if (hasChannelIdentity(entity) && entity.channelName) return;
  }
}

function applyShadowAnchors(entity: Entity, roots: ShadowRoot[]): void {
  for (const root of roots) {
    root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((anchor) => {
      applyAnchor(entity, anchor);
    });
    if (hasChannelIdentity(entity) && entity.channelName) return;
  }
}

export function cardEntity(card: Element): Entity {
  const entity: Entity = {};
  let roots: ShadowRoot[] | undefined;
  const cardRoots = (): ShadowRoot[] => (roots ??= shadowRootsWithin(card));

  // End-screen stills are the anchor itself, so it never appears in the subtree.
  const ownHref = card.getAttribute('href');
  if (ownHref) applyAnchor(entity, card as HTMLAnchorElement);

  applyAnchors(entity, card.querySelectorAll<HTMLAnchorElement>('a[href]'));

  if (!hasChannelIdentity(entity) || !entity.channelName) applyShadowAnchors(entity, cardRoots());

  entity.title = titleOf(card, cardRoots);
  const still = hasChannelIdentity(entity) ? null : endScreenChannel(card);
  if (still?.handle) entity.handle = still.handle;
  const channelName = entity.channelName || lockupChannelName(card) || still?.name;
  if (channelName) entity.channelName = channelName;

  return entity;
}

export function commentEntity(thread: Element): Entity {
  const authorAnchor = thread.querySelector<HTMLAnchorElement>(
    'a[href*="/channel/"], a[href^="/@"], a[href*="/@"]',
  );

  const entity: Entity = {};
  if (authorAnchor) applyParsed(entity, parseYouTubeUrl(authorAnchor.getAttribute('href') ?? ''));

  const authorText = textOf(thread.querySelector('#author-text')) || textOf(authorAnchor);
  if (authorText) entity.commentAuthor = authorText;

  const content =
    textOf(thread.querySelector('#content-text')) ||
    textOf(thread.querySelector('yt-attributed-string'));
  if (content) entity.commentContent = content;

  return entity;
}

function channelLinkIn(root: ParentNode): ParsedUrl | null {
  for (const selector of CHANNEL_LINK_SELECTORS) {
    for (const link of root.querySelectorAll(selector)) {
      const parsed = parseYouTubeUrl(link.getAttribute('href') ?? '');
      if (parsed.channelId || parsed.handle) return parsed;
    }
  }
  return null;
}

function ownerElementIn(scope: ParentNode): Element | null {
  for (const selector of OWNER_SCOPES) {
    const owner = scope.querySelector(selector);
    if (owner) return owner;
  }
  return null;
}

interface VideoScope {
  root: ParentNode;
  // `owned` means the root holds only the video on screen, so it may stand in
  // for a missing owner block.
  owned: boolean;
}

function videoScope(videoId: string, kind: ParsedUrl['kind']): VideoScope | null {
  if (kind === 'shorts') {
    const reel = document.querySelector(ACTIVE_REEL_SELECTOR);
    return reel ? { root: reel, owned: true } : null;
  }
  const watch = document.querySelector('ytd-watch-flexy');
  const attribute = watch?.getAttribute('video-id');
  if (!watch || !attribute) return { root: document, owned: false };
  return attribute === videoId ? { root: watch, owned: false } : null;
}

// The watch element and the document also hold the sidebar and stale SPA
// content, so their first channel link (a related channel, the previous video's
// owner) must not become this page's channel. Only an exact root may be used
// when the page has no owner block yet.
function ownerFor(scope: VideoScope): ParentNode | null {
  return ownerElementIn(scope.root) ?? (scope.owned ? scope.root : null);
}

function channelNameIn(scope: ParentNode): string {
  for (const selector of CHANNEL_PAGE_NAME_SELECTORS) {
    const name = textOf(scope.querySelector(selector));
    if (name) return name;
  }
  return '';
}

// Some pages link the channel only in the other URL form (a /channel/UC… page
// usually links /@handle), so a form mismatch alone is no evidence of another
// channel. Only a comparable link that names a different channel rejects the
// header; with nothing comparable the name comes from the page's own header.
function channelHeaderConflicts(scope: ParentNode, page: ParsedUrl): boolean {
  const id = page.channelId ?? '';
  const handle = page.handle ? normalizeHandle(page.handle) : '';
  let comparable = false;
  for (const selector of CHANNEL_LINK_SELECTORS) {
    for (const link of scope.querySelectorAll(selector)) {
      const parsed = parseYouTubeUrl(link.getAttribute('href') ?? '');
      if (id && parsed.channelId) {
        comparable = true;
        if (parsed.channelId === id) return false;
      }
      if (handle && parsed.handle) {
        comparable = true;
        if (normalizeHandle(parsed.handle) === handle) return false;
      }
    }
  }
  return comparable;
}

function channelNameForPage(page: ParsedUrl): string {
  if (!page.channelId && !page.handle) return '';
  for (const selector of CHANNEL_PAGE_NAME_SELECTORS) {
    const element = document.querySelector(selector);
    const header = element?.closest(CHANNEL_HEADER_SCOPE_SELECTOR);
    if (!element || !header || channelHeaderConflicts(header, page)) continue;
    const name = textOf(element);
    if (name) return name;
  }
  return '';
}

// The page header links the channel in the other form too (a /channel/UC… page
// usually links /@handle). The URL alone cannot match a rule that names the
// channel the other way, and DNR only covers the URL form the rule carries.
function channelIdentityForPage(page: ParsedUrl): ParsedUrl | null {
  if (!page.channelId && !page.handle) return null;
  for (const selector of CHANNEL_PAGE_NAME_SELECTORS) {
    const element = document.querySelector(selector);
    const header = element?.closest(CHANNEL_HEADER_SCOPE_SELECTOR);
    if (header && !channelHeaderConflicts(header, page)) return channelLinkIn(header);
  }
  return null;
}

export function isInOwnerScope(node: Element): boolean {
  return Boolean(closestAcrossShadow(node, OWNER_SCOPE_SELECTOR));
}

export function isInPageTitleScope(node: Element): boolean {
  return Boolean(closestAcrossShadow(node, PAGE_TITLE_SCOPE_SELECTOR));
}

// A channel page takes its identity from the header, which is in neither the
// owner nor the page-title scope.
export function isInChannelScope(node: Element): boolean {
  return Boolean(closestAcrossShadow(node, CHANNEL_HEADER_SCOPE_SELECTOR));
}

export function currentContext(): Entity {
  const entity: Entity = {};
  const page = parseYouTubeUrl(window.location.href);
  applyParsed(entity, page);

  if (entity.videoId) {
    applyPageMetadata(entity);
    const scope = videoScope(entity.videoId, page.kind);
    if (!scope) return entity;
    const owner = ownerFor(scope);
    if (owner) {
      const link = channelLinkIn(owner);
      if (link) applyParsed(entity, link);
      const name = channelNameIn(owner);
      if (name) entity.channelName = name;
    }
    if (!entity.title) {
      const title = firstText(document, PAGE_TITLE_SELECTORS);
      if (title) entity.title = title;
    }
    return entity;
  }

  const name = channelNameForPage(page);
  if (name) entity.channelName = name;
  const identity = channelIdentityForPage(page);
  if (identity) applyParsed(entity, identity);
  return entity;
}
