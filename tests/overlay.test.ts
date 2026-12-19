import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  blockSurface,
  decidePage,
  hasRequiredIdentity,
  needsIdentity,
  type PageFacts,
} from '../src/content/evaluate';
import { defaultAreas } from '../src/shared/defaults';
import { compilePatterns } from '../src/shared/patterns';
import type { CompiledRules } from '../src/shared/types';

describe('blockSurface', () => {
  it('blanks the player on every video page, whatever the reason', () => {
    for (const kind of ['video', 'shorts', 'live', 'embed'] as const) {
      expect(blockSurface(kind)).toBe('blank');
    }
  });

  it('keeps the full overlay for channel pages', () => {
    expect(blockSurface('channel')).toBe('channel');
    expect(blockSurface('handle')).toBe('channel');
  });
});

describe('decidePage', () => {
  function facts(overrides: Partial<PageFacts> = {}): PageFacts {
    return {
      enabled: true,
      kind: 'video',
      path: '/watch',
      href: 'https://www.youtube.com/watch?v=abcdefghijk',
      areas: defaultAreas(),
      videoId: 'abcdefghijk',
      blocked: null,
      needsIdentity: false,
      hasIdentity: true,
      waitedMs: 0,
      ...overrides,
    };
  }

  it('clears a matched rule while blocking is off', () => {
    expect(
      decidePage(facts({ enabled: false, blocked: { kind: 'video', value: 'abcdefghijk' } })),
    ).toEqual({ action: 'clear', resetIdentity: true });
  });

  it('redirects an enabled area before the page kind is considered', () => {
    const areas = { ...defaultAreas(), trendingPage: true };
    expect(decidePage(facts({ kind: 'other', path: '/feed/trending', areas }))).toEqual({
      action: 'redirect',
    });
  });

  it('redirects a mix playlist page instead of covering a player that is not there', () => {
    const areas = { ...defaultAreas(), mixPlaylists: true };
    expect(
      decidePage(
        facts({
          path: '/playlist',
          href: 'https://www.youtube.com/playlist?list=RDabcdefghijk',
          areas,
        }),
      ),
    ).toEqual({ action: 'redirect' });
  });

  it('clears an unsupported page even when a rule matches', () => {
    expect(
      decidePage(
        facts({ kind: 'other', path: '/results', blocked: { kind: 'video', value: 'x' } }),
      ),
    ).toEqual({ action: 'clear', resetIdentity: true });
  });

  it('blanks a video page and takes over a channel page', () => {
    const video = { kind: 'video', value: 'abcdefghijk' } as const;
    expect(decidePage(facts({ blocked: video }))).toEqual({ action: 'blank', reason: video });

    const channel = { kind: 'channel', value: 'UCuAXFkgsw1L7xaCfnd5JJOw' } as const;
    expect(
      decidePage(
        facts({
          kind: 'channel',
          path: '/channel/UCuAXFkgsw1L7xaCfnd5JJOw',
          href: 'https://www.youtube.com/channel/UCuAXFkgsw1L7xaCfnd5JJOw',
          videoId: null,
          blocked: channel,
        }),
      ),
    ).toEqual({ action: 'channel', reason: channel });
  });

  it('keeps a matched rule ahead of the mix cover', () => {
    const areas = { ...defaultAreas(), mixPlaylists: true };
    const blocked = { kind: 'channel', value: 'UCuAXFkgsw1L7xaCfnd5JJOw' } as const;
    expect(
      decidePage(
        facts({
          areas,
          href: 'https://www.youtube.com/watch?v=abcdefghijk&list=RDlmnopqrstuv',
          blocked,
        }),
      ),
    ).toEqual({ action: 'blank', reason: blocked });
  });

  it('offers the standalone video when only the mix is blocked', () => {
    const areas = { ...defaultAreas(), mixPlaylists: true };
    expect(
      decidePage(
        facts({ areas, href: 'https://www.youtube.com/watch?v=abcdefghijk&list=RDlmnopqrstuv' }),
      ),
    ).toEqual({ action: 'blank', reason: { kind: 'mix', value: 'abcdefghijk' } });
  });

  it('keeps a video that YouTube opened with its own radio queue', () => {
    const areas = { ...defaultAreas(), mixPlaylists: true };
    expect(
      decidePage(
        facts({ areas, href: 'https://www.youtube.com/watch?v=abcdefghijk&list=RDabcdefghijk' }),
      ),
    ).toEqual({ action: 'clear', resetIdentity: false });
  });

  it('holds the player only while a video identity is missing and within the wait', () => {
    const waiting = facts({
      kind: 'video',
      path: '/watch',
      needsIdentity: true,
      hasIdentity: false,
    });
    expect(decidePage(waiting)).toEqual({ action: 'pending' });
    expect(decidePage({ ...waiting, waitedMs: 60_000 })).toEqual({
      action: 'clear',
      resetIdentity: false,
    });
  });

  it('never delays a Shorts video for a missing identity', () => {
    expect(
      decidePage(
        facts({
          kind: 'shorts',
          path: '/shorts/abcdefghijk',
          href: 'https://www.youtube.com/shorts/abcdefghijk',
          needsIdentity: true,
          hasIdentity: false,
        }),
      ),
    ).toEqual({ action: 'clear', resetIdentity: false });
  });

  it('does not hold a channel page for a missing identity', () => {
    expect(
      decidePage(
        facts({
          kind: 'channel',
          path: '/channel/UCuAXFkgsw1L7xaCfnd5JJOw',
          href: 'https://www.youtube.com/channel/UCuAXFkgsw1L7xaCfnd5JJOw',
          videoId: null,
          needsIdentity: true,
          hasIdentity: false,
        }),
      ),
    ).toEqual({ action: 'clear', resetIdentity: false });
  });

  it('clears an allowed page without resetting the identity', () => {
    expect(decidePage(facts())).toEqual({ action: 'clear', resetIdentity: false });
  });
});

describe('page identity requirements', () => {
  function rules(overrides: Partial<CompiledRules> = {}): CompiledRules {
    return {
      videoIds: new Set(),
      channelIds: new Set(),
      handles: new Set(),
      channelNames: new Set(),
      weakChannelNames: new Set(),
      titleFilters: [],
      channelFilters: [],
      commentFilters: [],
      ...overrides,
    };
  }

  it('requires the field each rule reads instead of any identity', () => {
    const channelId = rules({ channelIds: new Set(['UCuAXFkgsw1L7xaCfnd5JJOw']) });
    expect(needsIdentity(channelId)).toBe(true);
    expect(hasRequiredIdentity({ title: 'A video' }, channelId)).toBe(false);
    expect(hasRequiredIdentity({ channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw' }, channelId)).toBe(true);

    const eitherForm = rules({
      channelIds: new Set(['UCuAXFkgsw1L7xaCfnd5JJOw']),
      handles: new Set(['blocked']),
    });
    expect(hasRequiredIdentity({ handle: 'blocked' }, eitherForm)).toBe(true);
    expect(hasRequiredIdentity({ channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw' }, eitherForm)).toBe(true);
    expect(hasRequiredIdentity({ title: 'A video' }, eitherForm)).toBe(false);

    const title = rules({ titleFilters: compilePatterns(['spoiler']) });
    expect(hasRequiredIdentity({ channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw' }, title)).toBe(false);
    expect(hasRequiredIdentity({ title: 'Spoiler ending' }, title)).toBe(true);

    const channelFilter = rules({ channelFilters: compilePatterns(['news']) });
    expect(hasRequiredIdentity({ channelName: 'News' }, channelFilter)).toBe(true);
    expect(hasRequiredIdentity({ handle: 'news' }, channelFilter)).toBe(true);
    expect(hasRequiredIdentity({ title: 'News' }, channelFilter)).toBe(false);
  });

  it('accepts a strong id without a display name unless a weak name rule exists', () => {
    const strong = rules({
      channelIds: new Set(['UCuAXFkgsw1L7xaCfnd5JJOw']),
      channelNames: new Set(['blocked channel']),
    });
    expect(hasRequiredIdentity({ channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw' }, strong)).toBe(true);
    expect(hasRequiredIdentity({ channelName: 'Blocked channel' }, strong)).toBe(false);

    const weak = rules({
      channelIds: strong.channelIds,
      channelNames: strong.channelNames,
      weakChannelNames: new Set(['blocked channel']),
    });
    expect(hasRequiredIdentity({ channelId: 'UCuAXFkgsw1L7xaCfnd5JJOw' }, weak)).toBe(false);
  });

  it('does not wait for identity when only video ids or comment filters block', () => {
    expect(needsIdentity(rules({ videoIds: new Set(['abcdefghijk']) }))).toBe(false);
    expect(needsIdentity(rules({ commentFilters: compilePatterns(['spam']) }))).toBe(false);
    expect(needsIdentity(rules())).toBe(false);
  });
});

describe('player selectors', () => {
  const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

  it('keeps the cover list in sync with the CSS hide list', () => {
    const source = read('../src/content/blank-cover.ts');
    const css = read('../src/content/content.css');
    const array = /const PLAYER_BOX_SELECTORS = \[([\s\S]*?)\n\];/.exec(source)?.[1] ?? '';
    const inSource = new Set(array.match(/'[^']+'/g)?.map((value) => value.slice(1, -1)) ?? []);
    // `video` is the cover's last-resort element, not a container the CSS targets.
    inSource.delete('video');

    const block = /html\.ytb-blank-player\s*:is\(([\s\S]*?)\)\s*\{/.exec(css)?.[1] ?? '';
    const inCss = new Set(
      block
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    );

    expect(inSource).toEqual(inCss);
  });
});
