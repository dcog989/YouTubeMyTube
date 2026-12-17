import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cardEntity, commentEntity, currentContext, entityKey } from '../src/content/entity';
import {
  ACTIVE_REEL_SELECTOR,
  CARD_SELECTOR,
  END_SCREEN_AUTHOR_SELECTOR,
  END_SCREEN_TITLE_SELECTOR,
  METADATA_SELECTOR,
  PAGE_TITLE_SELECTORS,
} from '../src/content/entity-selectors';

// The extractors only need the few Element members they read; a plain stub
// keeps these tests free of a DOM implementation.
class FakeElement {}

beforeAll(() => {
  vi.stubGlobal('Element', FakeElement);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

interface StubOptions {
  selectors?: Record<string, Element | Element[]>;
  attributes?: Record<string, string>;
  text?: string;
}

function stub({ selectors = {}, attributes = {}, text = '' }: StubOptions = {}): Element {
  return Object.assign(new FakeElement(), {
    querySelector: (selector: string) => selectors[selector] ?? null,
    querySelectorAll: (selector: string) => {
      const match = selectors[selector];
      if (match === undefined) return [];
      return Array.isArray(match) ? match : [match];
    },
    getAttribute: (name: string) => attributes[name] ?? null,
    textContent: text,
    contains: () => false,
  }) as unknown as Element;
}

function anchor(href: string, text = ''): Element {
  return stub({ attributes: { href }, text });
}

describe('cardEntity', () => {
  it('includes both end-screen layouts in the card selector', () => {
    expect(CARD_SELECTOR).toContain('.ytp-videowall-still');
    expect(CARD_SELECTOR).toContain('.ytp-modern-videowall-still');
  });

  it('covers the carousel element in the card and Shorts title selectors', () => {
    expect(CARD_SELECTOR).toContain('ytd-reel-video-renderer-cow');
    expect(PAGE_TITLE_SELECTORS.join(',')).toContain('ytd-reel-video-renderer-cow');
  });

  it('covers watch-page playlist panel items in the card selector', () => {
    expect(CARD_SELECTOR).toContain('ytd-playlist-panel-video-renderer');
  });

  it('reads the video, channel and title from the card DOM', () => {
    const card = stub({
      selectors: {
        'a[href]': [anchor('/watch?v=abcdefghijk'), anchor('/@RickAstley', 'Rick Astley')],
        'a[title]': stub({ attributes: { title: '  Never Gonna Give You Up ' } }),
      },
    });

    expect(cardEntity(card)).toEqual({
      videoId: 'abcdefghijk',
      handle: 'RickAstley',
      channelName: 'Rick Astley',
      title: 'Never Gonna Give You Up',
    });
  });

  it('keeps selector order between the light DOM and shadow roots for the title', () => {
    const lightWatchLink = anchor('/watch?v=abcdefghijk', '12:34');
    const shadowTitle = stub({ text: 'Real title' });
    const shadow = Object.assign(new FakeElement(), {
      querySelector: (selector: string) =>
        selector === '.yt-lockup-metadata-view-model__title' ? shadowTitle : null,
      querySelectorAll: () => [] as Element[],
    });
    const card = Object.assign(
      stub({
        selectors: {
          'a[href]': [lightWatchLink],
          'a[href*="/watch"]': lightWatchLink,
        },
      }),
      { shadowRoot: shadow },
    ) as unknown as Element;

    expect(cardEntity(card).title).toBe('Real title');
  });

  it('keeps scanning past the textless avatar link for the channel name', () => {
    const card = stub({
      selectors: {
        'a[href]': [
          anchor('/watch?v=abcdefghijk'),
          anchor('/@RickAstley'),
          anchor('/channel/UCuAXFkgsw1L7xaCfnd5JJOw', 'Rick Astley'),
        ],
        'a[title]': stub({ attributes: { title: 'A video' } }),
      },
    });

    expect(cardEntity(card)).toEqual({
      videoId: 'abcdefghijk',
      handle: 'RickAstley',
      channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw',
      channelName: 'Rick Astley',
      title: 'A video',
    });
  });

  it('marks a Shorts card so the channel lookup can run', () => {
    const card = stub({
      selectors: {
        'a[href]': [anchor('/shorts/abcdefghijk')],
        '.shortsLockupViewModelHostMetadataTitle': stub({ text: 'A short' }),
      },
    });

    const entity = cardEntity(card);
    expect(entity.videoId).toBe('abcdefghijk');
    expect(entity.isShorts).toBe(true);
    expect(entity.title).toBe('A short');
  });

  it('reads an end-screen recommendation tile', () => {
    const card = stub({
      attributes: { href: '/watch?v=yPYZpwSpKmA' },
      selectors: {
        [END_SCREEN_TITLE_SELECTOR]: stub({ text: 'Together Forever' }),
        [END_SCREEN_AUTHOR_SELECTOR]: stub({ text: 'Rick Astley • 209M views' }),
      },
    });

    expect(cardEntity(card)).toEqual({
      videoId: 'yPYZpwSpKmA',
      channelName: 'Rick Astley',
      title: 'Together Forever',
    });
  });

  it('reads an end-screen handle when the tile shows one', () => {
    const card = stub({
      attributes: { href: '/watch?v=yPYZpwSpKmA' },
      selectors: {
        [END_SCREEN_TITLE_SELECTOR]: stub({ text: 'Together Forever' }),
        [END_SCREEN_AUTHOR_SELECTOR]: stub({ text: '@gazm_vlogger • 1.2K views' }),
      },
    });

    expect(cardEntity(card)).toEqual({
      videoId: 'yPYZpwSpKmA',
      handle: 'gazm_vlogger',
      title: 'Together Forever',
    });
  });

  it('falls back to the first metadata text that is not a view count or date', () => {
    const metadata = stub({
      selectors: {
        [METADATA_SELECTOR]: [
          stub({ text: '1.2M views' }),
          stub({ text: '3 days ago' }),
          stub({ text: 'Rick Astley' }),
        ],
      },
    });
    const card = stub({
      selectors: {
        'a[href]': [anchor('/watch?v=abcdefghijk')],
        '#video-title': stub({ text: 'A video' }),
        'yt-content-metadata-view-model': metadata,
      },
    });

    expect(cardEntity(card).channelName).toBe('Rick Astley');
  });

  it('continues into shadow roots when light metadata is only noise', () => {
    const shadowName = stub({ text: 'Rick Astley' });
    const shadow = Object.assign(new FakeElement(), {
      querySelector: () => null,
      querySelectorAll: (selector: string) =>
        selector === METADATA_SELECTOR ? [shadowName] : ([] as Element[]),
    });
    const metadata = Object.assign(
      stub({
        selectors: {
          [METADATA_SELECTOR]: [stub({ text: '1.2M views' }), stub({ text: '3 days ago' })],
        },
      }),
      { shadowRoot: shadow },
    ) as unknown as Element;
    const card = stub({
      selectors: {
        'a[href]': [anchor('/watch?v=abcdefghijk')],
        '#video-title': stub({ text: 'A video' }),
        'yt-content-metadata-view-model': metadata,
      },
    });

    expect(cardEntity(card).channelName).toBe('Rick Astley');
  });

  it('keeps a channel name that only contains metadata words', () => {
    const metadata = stub({
      selectors: {
        [METADATA_SELECTOR]: [
          stub({ text: '1.2M views' }),
          stub({ text: '3 days ago' }),
          stub({ text: 'Ago' }),
        ],
      },
    });
    const card = stub({
      selectors: {
        'a[href]': [anchor('/watch?v=abcdefghijk')],
        '#video-title': stub({ text: 'A video' }),
        'yt-content-metadata-view-model': metadata,
      },
    });

    expect(cardEntity(card).channelName).toBe('Ago');
  });
});

describe('commentEntity', () => {
  it('reads the author, handle and body from the comment DOM', () => {
    const thread = stub({
      selectors: {
        'a[href*="/channel/"], a[href^="/@"], a[href*="/@"]': anchor('/@SomeUser'),
        '#author-text': stub({ text: ' Some User ' }),
        '#content-text': stub({ text: ' buy my course ' }),
      },
    });

    expect(commentEntity(thread)).toEqual({
      handle: 'SomeUser',
      commentAuthor: 'Some User',
      commentContent: 'buy my course',
    });
  });
});

describe('currentContext', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('Element', FakeElement);
  });

  function page(identifier: string, extraSelectors: Record<string, Element> = {}): Element {
    const author = stub({
      selectors: {
        'link[itemprop="url"]': stub({
          attributes: { href: 'http://www.youtube.com/@RickAstleyYT' },
        }),
        'link[itemprop="name"], meta[itemprop="name"]': stub({
          attributes: { content: 'Rick Astley' },
        }),
      },
    });
    const document = stub({
      selectors: {
        'meta[itemprop="identifier"]': stub({ attributes: { content: identifier } }),
        'meta[itemprop="name"]': stub({
          attributes: { content: 'Never Gonna Give You Up' },
        }),
        'span[itemprop="author"]': author,
        ...extraSelectors,
      },
    });
    vi.stubGlobal('document', document);
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    });
    return document;
  }

  it('reads the channel and title from head data before the player DOM exists', () => {
    page('dQw4w9WgXcQ');
    expect(currentContext()).toEqual({
      videoId: 'dQw4w9WgXcQ',
      handle: 'RickAstleyYT',
      channelName: 'Rick Astley',
      title: 'Never Gonna Give You Up',
    });
  });

  it('ignores head data left behind by a previous navigation', () => {
    page('aaaaaaaaaaa');
    expect(currentContext()).toEqual({ videoId: 'dQw4w9WgXcQ' });
  });

  it('does not take the author name meta for the video title', () => {
    const authorMeta = stub({ attributes: { content: 'Rick Astley' } });
    const videoMeta = stub({ attributes: { content: 'Never Gonna Give You Up' } });
    const author = Object.assign(
      stub({
        selectors: {
          'link[itemprop="url"]': stub({
            attributes: { href: 'http://www.youtube.com/@RickAstleyYT' },
          }),
        },
      }),
      { contains: (node: Element) => node === authorMeta },
    );
    vi.stubGlobal(
      'document',
      stub({
        selectors: {
          'meta[itemprop="identifier"]': stub({ attributes: { content: 'dQw4w9WgXcQ' } }),
          'meta[itemprop="name"]': [authorMeta, videoMeta],
          'span[itemprop="author"]': author,
        },
      }),
    );
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    });

    expect(currentContext()).toEqual({
      videoId: 'dQw4w9WgXcQ',
      handle: 'RickAstleyYT',
      title: 'Never Gonna Give You Up',
    });
  });

  it('keeps the validated head title over a stale DOM title', () => {
    page('dQw4w9WgXcQ', {
      'ytd-watch-metadata #title h1 yt-formatted-string': stub({ text: 'Old title' }),
    });
    expect(currentContext().title).toBe('Never Gonna Give You Up');
  });

  it('uses the DOM title when head metadata is stale', () => {
    page('aaaaaaaaaaa', {
      'ytd-watch-metadata #title h1 yt-formatted-string': stub({ text: 'Current title' }),
    });
    expect(currentContext()).toEqual({ videoId: 'dQw4w9WgXcQ', title: 'Current title' });
  });

  it('reads the channel from the active Shorts reel when head data is stale', () => {
    const reel = stub({
      selectors: {
        'a[href^="/@"]': [anchor('/@moreperfectunion/shorts')],
      },
    });
    vi.stubGlobal(
      'document',
      stub({
        selectors: {
          'meta[itemprop="identifier"]': stub({ attributes: { content: 'aaaaaaaaaaa' } }),
          [ACTIVE_REEL_SELECTOR]: reel,
        },
      }),
    );
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/shorts/3iSKQWwbOtA' },
    });

    expect(currentContext()).toEqual({
      videoId: '3iSKQWwbOtA',
      handle: 'moreperfectunion',
    });
  });

  it('reads the other identity form from the channel page header', () => {
    const link = stub({ attributes: { href: '/@RickAstleyYT' } });
    const header = Object.assign(new FakeElement(), {
      querySelectorAll: (selector: string) =>
        selector === '#avatar-link[href]' ? [link] : ([] as Element[]),
    });
    const name = Object.assign(stub({ text: 'Rick Astley' }), {
      closest: () => header,
    });
    vi.stubGlobal('document', stub({ selectors: { 'ytd-channel-name #text': name } }));
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/channel/UCuAXFkgsw1L7xaCfnd5JJOw' },
    });

    // The /channel/ URL names the id; the header link supplies the handle so a
    // handle-only rule can block this page too. A header that links the other
    // form is still the page's own, so its name matches a name-only entry.
    expect(currentContext()).toEqual({
      channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw',
      channelName: 'Rick Astley',
      handle: 'RickAstleyYT',
    });
  });

  it('rejects a header that links a different channel in the same form', () => {
    const link = stub({ attributes: { href: '/@SomebodyElse' } });
    const header = Object.assign(new FakeElement(), {
      querySelectorAll: (selector: string) =>
        selector === '#avatar-link[href]' ? [link] : ([] as Element[]),
    });
    const name = Object.assign(stub({ text: 'Rick Astley' }), {
      closest: () => header,
    });
    vi.stubGlobal('document', stub({ selectors: { 'ytd-channel-name #text': name } }));
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/@RickAstleyYT' },
    });

    expect(currentContext()).toEqual({ handle: 'RickAstleyYT' });
  });

  it('ignores a channel name element outside the channel header', () => {
    const staleName = Object.assign(stub({ text: 'Stale Channel' }), {
      closest: () => null,
    });
    vi.stubGlobal('document', stub({ selectors: { 'ytd-channel-name #text': staleName } }));
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/@RickAstleyYT' },
    });

    expect(currentContext()).toEqual({ handle: 'RickAstleyYT' });
  });

  it('does not take an identity link from a conflicting channel header', () => {
    const idLink = stub({ attributes: { href: '/channel/UCuAXFkgsw1L7xaCfnd5JJOw' } });
    const handleLink = stub({ attributes: { href: '/@SomebodyElse' } });
    const header = Object.assign(new FakeElement(), {
      querySelectorAll: (selector: string) => {
        if (selector === '#avatar-link[href]') return [idLink];
        if (selector === 'a[href^="/@"]') return [handleLink];
        if (selector === 'a[href^="/channel/"]') return [idLink];
        return [] as Element[];
      },
    });
    const name = Object.assign(stub({ text: 'Rick Astley' }), {
      closest: () => header,
    });
    vi.stubGlobal('document', stub({ selectors: { 'ytd-channel-name #text': name } }));
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/@RickAstleyYT' },
    });

    expect(currentContext()).toEqual({ handle: 'RickAstleyYT' });
  });

  it('does not take a sidebar channel for the page channel', () => {
    vi.stubGlobal(
      'document',
      stub({
        selectors: {
          'ytd-watch-flexy': stub(),
          'a[href^="/@"]': anchor('/@RelatedChannel'),
        },
      }),
    );
    vi.stubGlobal('window', {
      location: { href: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    });

    // No owner block yet: the sidebar link must not become this page's channel.
    expect(currentContext()).toEqual({ videoId: 'dQw4w9WgXcQ' });
  });
});

describe('entityKey', () => {
  it('joins the identity fields that decide a re-evaluation', () => {
    expect(entityKey({ videoId: 'abc', channelId: 'UC1' })).toBe(
      ['abc', 'UC1', '', '', '', '', '', ''].join('\u0000'),
    );
    expect(
      entityKey({
        videoId: 'abc',
        channelId: 'UC1',
        handle: 'foo',
        channelName: 'Foo',
        title: 'T',
        commentAuthor: 'A',
        commentContent: 'C',
      }),
    ).toBe(['abc', 'UC1', 'foo', 'Foo', 'T', 'A', 'C', ''].join('\u0000'));
  });

  it('returns an empty key for an empty entity', () => {
    expect(entityKey({ videoId: 'abc', channelId: '', title: '' })).toBe(
      ['abc', '', '', '', '', '', '', ''].join('\u0000'),
    );
    expect(entityKey({})).toBe('');
  });

  it('keeps fields distinct when their contents would otherwise run together', () => {
    expect(entityKey({ channelId: 'ab', handle: 'c' })).not.toBe(
      entityKey({ channelId: 'a', handle: 'bc' }),
    );
  });

  it('keeps empty slots so fields cannot shift into each other', () => {
    expect(entityKey({ videoId: 'abc', channelName: 'Foo' })).not.toBe(
      entityKey({ videoId: 'abc', title: 'Foo' }),
    );
    expect(entityKey({ videoId: 'abc', channelId: 'Foo' })).not.toBe(
      entityKey({ videoId: 'abc', handle: 'Foo' }),
    );
  });

  it('changes when a card turns into a Shorts card', () => {
    expect(entityKey({ videoId: 'abc', isShorts: true })).not.toBe(entityKey({ videoId: 'abc' }));
  });
});
