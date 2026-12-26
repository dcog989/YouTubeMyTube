import { describe, expect, it } from 'vitest';
import { defaultState } from '../src/shared/defaults';
import { normalizeState, ruleCount } from '../src/shared/normalize';

describe('defaultState', () => {
  it('starts empty, disabled areas and enabled blocking', () => {
    const state = defaultState();
    expect(ruleCount(state)).toBe(0);
    expect(Object.values(state.areas).every((value) => value === false)).toBe(true);
    expect(state.settings.enabled).toBe(true);
    expect(state.settings.theme).toBe('system');
  });
});

describe('normalizeState', () => {
  it('falls back to defaults for non-objects', () => {
    expect(normalizeState(null)).toEqual(defaultState());
    expect(normalizeState('nope')).toEqual(defaultState());
    expect(normalizeState(42)).toEqual(defaultState());
  });

  it('keeps only well-formed channel and video entries', () => {
    const state = normalizeState({
      rules: {
        channels: [
          { id: 'UC1', name: 'One', handle: 'one' },
          { id: '', handle: 'two' },
          { id: '', name: '', handle: '' },
          { id: 'UC1', name: 'dupe', handle: '' },
          { id: 5 },
        ],
        videos: [
          { id: 'abc', title: 'A' },
          { id: 'abc', title: 'dupe' },
          { id: '' },
          { title: 'no id' },
        ],
      },
    });
    expect(state.rules.channels).toEqual([
      { id: 'UC1', name: 'One', handle: 'one' },
      { id: '', name: '', handle: 'two' },
    ]);
    expect(state.rules.videos).toEqual([{ id: 'abc', title: 'A' }]);
  });

  it('merges duplicate video rows instead of dropping their title', () => {
    const state = normalizeState({
      rules: {
        videos: [
          { id: 'abc', title: '', lookupFailed: true },
          { id: 'abc', title: 'A' },
        ],
      },
    });
    expect(state.rules.videos).toEqual([{ id: 'abc', title: 'A' }]);
  });

  it('keeps a video failure flag while duplicates carry no title', () => {
    const state = normalizeState({
      rules: {
        videos: [
          { id: 'abc', title: '' },
          { id: 'abc', title: '', lookupFailed: true },
        ],
      },
    });
    expect(state.rules.videos).toEqual([{ id: 'abc', title: '', lookupFailed: true }]);
  });

  it('merges duplicate channel rows and keeps the failure flag only while incomplete', () => {
    const completed = normalizeState({
      rules: {
        channels: [
          { id: 'UC1', name: '', handle: '', lookupFailed: true },
          { id: 'UC1', name: 'Music', handle: '' },
        ],
      },
    });
    expect(completed.rules.channels).toEqual([{ id: 'UC1', name: 'Music', handle: '' }]);

    const incomplete = normalizeState({
      rules: {
        channels: [
          { id: 'UC1', name: '', handle: '' },
          { id: 'UC1', name: '', handle: '', lookupFailed: true },
        ],
      },
    });
    expect(incomplete.rules.channels).toEqual([
      { id: 'UC1', name: '', handle: '', lookupFailed: true },
    ]);
  });

  it('normalizes channel handles so they are not double-prefixed', () => {
    const state = normalizeState({ rules: { channels: [{ id: '', handle: '@Foo' }] } });
    expect(state.rules.channels[0]).toEqual({ id: '', name: '', handle: 'foo' });
  });

  it('keeps name-only channel entries and dedupes them by name', () => {
    const state = normalizeState({
      rules: {
        channels: [
          { id: '', name: 'Rick Astley', handle: '' },
          { id: '', name: 'rick astley', handle: '' },
          { id: '', name: '', handle: '' },
        ],
      },
    });
    expect(state.rules.channels).toEqual([{ id: '', name: 'Rick Astley', handle: '' }]);
  });

  it('merges duplicate channel rows instead of dropping their fields', () => {
    const state = normalizeState({
      rules: {
        channels: [
          { id: 'UC1', name: '', handle: '' },
          { id: 'UC1', name: 'Foo', handle: 'foo' },
        ],
      },
    });
    expect(state.rules.channels).toEqual([{ id: 'UC1', name: 'Foo', handle: 'foo' }]);
  });

  it('drops a name-only row that matches a stronger row', () => {
    const state = normalizeState({
      rules: {
        channels: [
          { id: '', name: 'Foo', handle: '' },
          { id: 'UC1', name: 'Foo', handle: 'foo' },
        ],
      },
    });
    expect(state.rules.channels).toEqual([{ id: 'UC1', name: 'Foo', handle: 'foo' }]);
  });

  it('trims and dedupes pattern lists', () => {
    const state = normalizeState({
      rules: { titleFilters: ['spam', ' spam ', 'spam', '  '] },
    });
    expect(state.rules.titleFilters).toEqual(['spam']);
  });

  it('dedupes keywords case-insensitively but keeps distinct regexes', () => {
    const state = normalizeState({
      rules: { titleFilters: ['Spam', 'spam', '/Spam/', '/spam/', '/Foo/7', '/foo/7'] },
    });
    expect(state.rules.titleFilters).toEqual(['/Foo/7', '/Spam/', '/spam/', 'Spam']);
  });

  it('preserves the lookupFailed marker on entities', () => {
    const state = normalizeState({
      rules: {
        channels: [{ id: 'UC1', name: '', handle: '', lookupFailed: true }],
        videos: [{ id: 'abc', title: '', lookupFailed: true }],
      },
    });
    expect(state.rules.channels[0]?.lookupFailed).toBe(true);
    expect(state.rules.videos[0]?.lookupFailed).toBe(true);
    expect(
      normalizeState({ rules: { videos: [{ id: 'x', title: '' }] } }).rules.videos[0],
    ).not.toHaveProperty('lookupFailed');
  });

  it('keeps only string entries in pattern lists', () => {
    const state = normalizeState({
      rules: { titleFilters: ['a', 1, null, 'b'], commentFilters: 'not-an-array' },
    });
    expect(state.rules.titleFilters).toEqual(['a', 'b']);
    expect(state.rules.commentFilters).toEqual([]);
  });

  it('ignores non-boolean area flags and keeps valid ones', () => {
    const state = normalizeState({
      areas: { trendingPage: true, shortsPage: 'yes', homePage: false },
    });
    expect(state.areas.trendingPage).toBe(true);
    expect(state.areas.shortsPage).toBe(false);
    expect(state.areas.homePage).toBe(false);
  });

  it('validates settings and falls back on bad values', () => {
    expect(normalizeState({ settings: { theme: 'neon' } }).settings.theme).toBe('system');
    expect(normalizeState({ settings: { theme: 'dark' } }).settings.theme).toBe('dark');
    expect(normalizeState({ settings: { enabled: 'yes' } }).settings.enabled).toBe(true);
    expect(normalizeState({ settings: { auditComments: true } }).settings.auditComments).toBe(true);
    expect(normalizeState({ settings: { auditComments: 'yes' } }).settings.auditComments).toBe(
      false,
    );
  });
});

describe('ruleCount', () => {
  it('sums entities, active pattern entries and enabled areas', () => {
    const state = defaultState();
    state.rules.videos = [{ id: 'a', title: '' }];
    state.rules.channels = [{ id: 'UC1', name: '', handle: '' }];
    state.rules.titleFilters = ['x', '// comment', '  // indented comment', '   ', ''];
    state.rules.commentFilters = ['y'];
    state.areas.homePage = true;
    expect(ruleCount(state)).toBe(5);
  });
});
