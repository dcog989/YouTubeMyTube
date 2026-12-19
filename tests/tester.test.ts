import { describe, expect, it } from 'vitest';
import { evaluateText, evaluateUrl } from '../src/options/tester';
import { defaultState } from '../src/shared/defaults';

describe('evaluateUrl', () => {
  it('matches an area from a scheme-less URL', () => {
    const state = defaultState();
    state.areas.trendingPage = true;

    expect(evaluateUrl('youtube.com/feed/trending', state)).toEqual({
      blocked: true,
      reason: { kind: 'area', value: 'trendingPage' },
    });
    expect(evaluateUrl('https://www.youtube.com/feed/trending', state).blocked).toBe(true);
    expect(evaluateUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', state).blocked).toBe(false);
  });

  it('accepts a bare video id like the Add box', () => {
    const state = defaultState();
    state.rules.videos.push({ id: 'dQw4w9WgXcQ', title: '' });

    expect(evaluateUrl('dQw4w9WgXcQ', state)).toEqual({
      blocked: true,
      reason: { kind: 'video', value: 'dQw4w9WgXcQ' },
    });
  });

  it('accepts a bare handle like the Add box', () => {
    const state = defaultState();
    state.rules.channels.push({ id: '', name: '', handle: 'somehandle' });

    expect(evaluateUrl('@SomeHandle', state).blocked).toBe(true);
  });

  it('reports mix watch and playlist URLs when the area is enabled', () => {
    const state = defaultState();
    state.areas.mixPlaylists = true;

    expect(
      evaluateUrl(
        'https://www.youtube.com/watch?v=5VUX2v0C1E8&list=RDxr2m9z0qnqk&start_radio=1',
        state,
      ),
    ).toEqual({
      blocked: true,
      reason: { kind: 'mix', value: '5VUX2v0C1E8' },
    });
    // YouTube adds this list to ordinary search results; the video still plays.
    expect(
      evaluateUrl(
        'https://www.youtube.com/watch?v=5VUX2v0C1E8&list=RD5VUX2v0C1E8&start_radio=1',
        state,
      ).blocked,
    ).toBe(false);
    expect(evaluateUrl('https://www.youtube.com/playlist?list=RDabc', state)).toEqual({
      blocked: true,
      reason: { kind: 'area', value: 'mixPlaylists' },
    });
    expect(
      evaluateUrl('https://www.youtube.com/watch?v=5VUX2v0C1E8&list=PL5VUX2v0C1E8', state).blocked,
    ).toBe(false);
  });

  it('reports the blocked video, not the mix, for a mix watch URL', () => {
    const state = defaultState();
    state.areas.mixPlaylists = true;
    state.rules.videos.push({ id: '5VUX2v0C1E8', title: '' });

    expect(
      evaluateUrl('https://www.youtube.com/watch?v=5VUX2v0C1E8&list=RD5VUX2v0C1E8', state),
    ).toEqual({ blocked: true, reason: { kind: 'video', value: '5VUX2v0C1E8' } });
  });

  it('reports nothing while blocking is disabled', () => {
    const state = defaultState();
    state.areas.trendingPage = true;
    state.settings.enabled = false;

    expect(evaluateUrl('https://www.youtube.com/feed/trending', state)).toEqual({ blocked: false });
  });

  it('ignores a URL that is not on YouTube', () => {
    const state = defaultState();
    state.areas.trendingPage = true;

    expect(evaluateUrl('https://example.com/feed/trending', state)).toEqual({ blocked: false });
  });
});

describe('evaluateText', () => {
  it('matches text rules while blocking is enabled', () => {
    const state = defaultState();
    state.rules.titleFilters.push('clickbait');

    expect(evaluateText('A clickbait title', 'title', state)).toEqual({
      blocked: true,
      reason: { kind: 'title', value: 'A clickbait title', filter: 'clickbait' },
    });
  });

  it('reports nothing while blocking is disabled', () => {
    const state = defaultState();
    state.settings.enabled = false;
    state.rules.titleFilters.push('clickbait');

    expect(evaluateText('A clickbait title', 'title', state)).toEqual({ blocked: false });
  });
});
