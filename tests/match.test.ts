import { describe, expect, it } from 'vitest';
import { defaultAreas, defaultRules } from '../src/shared/defaults';
import { areaForPath, matchDirectNavigation, matchEntity } from '../src/shared/match';
import { compileRules } from '../src/shared/rules';
import type { FilterRules } from '../src/shared/types';
import { parseYouTubeUrl } from '../src/shared/url';

function rulesWith(overrides: Partial<FilterRules> = {}) {
  return compileRules({ ...defaultRules(), ...overrides });
}

describe('matchEntity', () => {
  it('blocks exact video ids only', () => {
    const rules = rulesWith({ videos: [{ id: 'dQw4w9WgXcQ', title: '' }] });
    expect(matchEntity({ videoId: 'dQw4w9WgXcQ' }, rules).blocked).toBe(true);
    expect(matchEntity({ videoId: 'other' }, rules).blocked).toBe(false);
  });

  it('matches handles case-insensitively and ignores the @', () => {
    const rules = rulesWith({ channels: [{ id: '', name: '', handle: 'somechannel' }] });
    expect(matchEntity({ handle: '@SomeChannel' }, rules).blocked).toBe(true);
  });

  it('matches channel names as case-insensitive whole words', () => {
    const rules = rulesWith({ channelFilters: ['drama', 'ai'] });
    expect(matchEntity({ channelName: 'Daily Drama Recap' }, rules).blocked).toBe(true);
    expect(matchEntity({ channelName: 'plain' }, rules).blocked).toBe(false);
    expect(matchEntity({ channelName: 'plain AI' }, rules).blocked).toBe(true);
    expect(matchEntity({ channelName: 'Comedy Central' }, rules).blocked).toBe(false);
  });

  it('blocks exact channel names from blocked channel entries', () => {
    const rules = rulesWith({ channels: [{ id: '', name: 'Rick Astley', handle: '' }] });
    expect(matchEntity({ channelName: 'Rick Astley' }, rules).blocked).toBe(true);
    expect(matchEntity({ channelName: 'rick astley' }, rules).blocked).toBe(true);
    expect(matchEntity({ channelName: 'Rick Astley Tribute' }, rules).blocked).toBe(false);
  });

  it('blocks names from resolved channel entries that also carry an id', () => {
    const rules = rulesWith({
      channels: [{ id: 'UC1', name: 'Rick Astley', handle: 'RickAstley' }],
    });
    // The card has no id or handle, so the name is all we have to go on.
    expect(matchEntity({ channelName: 'Rick Astley' }, rules).blocked).toBe(true);
  });

  it('does not name-match a different channel that exposes its own identity', () => {
    const rules = rulesWith({
      channels: [{ id: 'UC1', name: 'Music', handle: 'music1' }],
    });
    expect(matchEntity({ channelId: 'UC2', channelName: 'Music' }, rules).blocked).toBe(false);
    expect(matchEntity({ handle: 'music2', channelName: 'Music' }, rules).blocked).toBe(false);
    expect(matchEntity({ channelId: 'UC1', channelName: 'Music' }, rules).blocked).toBe(true);
  });

  it('name-matches a card with an identity when the rule is name-only', () => {
    const rules = rulesWith({
      channels: [{ id: '', name: 'Music', handle: '' }],
    });
    expect(matchEntity({ channelId: 'UC2', channelName: 'Music' }, rules).blocked).toBe(true);
  });

  it('matches channel filters against handles', () => {
    const rules = rulesWith({ channelFilters: ['somehandle'] });
    expect(matchEntity({ handle: 'SomeHandle' }, rules).blocked).toBe(true);
  });

  it('supports regex patterns', () => {
    const rules = rulesWith({ titleFilters: ['/\\bspoiler(s)?\\b/i'] });
    expect(matchEntity({ title: 'Ending Spoilers revealed' }, rules).blocked).toBe(true);
    expect(matchEntity({ title: 'A nice video' }, rules).blocked).toBe(false);
  });

  it('matches comment filters against authors and content', () => {
    const rules = rulesWith({ commentFilters: ['spammer', '/free crypto/i'] });
    expect(matchEntity({ commentAuthor: 'Spammer' }, rules).blocked).toBe(true);
    expect(matchEntity({ commentAuthor: 'Spammer99' }, rules).blocked).toBe(false);
    expect(matchEntity({ commentContent: 'Get FREE CRYPTO now' }, rules).blocked).toBe(true);
    expect(matchEntity({ commentContent: 'Nice video' }, rules).blocked).toBe(false);
  });

  it('hides comments authored by a blocked channel name', () => {
    const rules = rulesWith({
      channels: [{ id: 'UC1', name: 'Rick Astley', handle: 'RickAstley' }],
    });
    expect(matchEntity({ commentAuthor: 'Rick Astley' }, rules).blocked).toBe(true);
    expect(matchEntity({ commentAuthor: 'Rick Astley Tribute' }, rules).blocked).toBe(false);
  });

  it('does not name-match a comment whose author exposes a different identity', () => {
    const rules = rulesWith({
      channels: [{ id: 'UC1', name: 'Music', handle: 'music1' }],
    });
    expect(matchEntity({ channelId: 'UC2', commentAuthor: 'Music' }, rules).blocked).toBe(false);
    expect(matchEntity({ handle: 'other', commentAuthor: 'Music' }, rules).blocked).toBe(false);
    expect(matchEntity({ channelId: 'UC1', commentAuthor: 'Music' }, rules).blocked).toBe(true);
  });

  it('name-matches a comment when the rule is name-only', () => {
    const rules = rulesWith({
      channels: [{ id: '', name: 'Music', handle: '' }],
    });
    expect(matchEntity({ channelId: 'UC2', commentAuthor: 'Music' }, rules).blocked).toBe(true);
  });

  it('matches channel filters against comment authors', () => {
    const rules = rulesWith({ channelFilters: ['drama'] });
    expect(matchEntity({ commentAuthor: 'Drama Daily' }, rules).blocked).toBe(true);
    expect(matchEntity({ commentAuthor: 'Comedy Central' }, rules).blocked).toBe(false);
  });

  it('reports the filter line that matched', () => {
    const rules = rulesWith({
      titleFilters: ['spoiler', '/\\bclickbait\\b/i'],
      channelFilters: ['Drama'],
      commentFilters: ['/free crypto/i'],
    });
    expect(matchEntity({ title: 'A spoiler' }, rules)).toEqual({
      blocked: true,
      reason: { kind: 'title', value: 'A spoiler', filter: 'spoiler' },
    });
    expect(matchEntity({ title: 'Total CLICKBAIT' }, rules)).toEqual({
      blocked: true,
      reason: { kind: 'title', value: 'Total CLICKBAIT', filter: '/\\bclickbait\\b/i' },
    });
    expect(matchEntity({ channelName: 'Daily DRAMA Recap' }, rules)).toEqual({
      blocked: true,
      reason: { kind: 'channelName', value: 'Daily DRAMA Recap', filter: 'Drama' },
    });
    expect(matchEntity({ commentContent: 'Get FREE CRYPTO now' }, rules)).toEqual({
      blocked: true,
      reason: { kind: 'comment', value: 'Get FREE CRYPTO now', filter: '/free crypto/i' },
    });
  });

  it('scans keywords on the full text but caps regex scans', () => {
    const keywordRules = rulesWith({ commentFilters: ['needle'] });
    expect(matchEntity({ commentContent: 'needle' }, keywordRules).blocked).toBe(true);
    expect(
      matchEntity({ commentContent: `${'x '.repeat(2500)}needle` }, keywordRules).blocked,
    ).toBe(true);

    const regexRules = rulesWith({ commentFilters: ['/needle/'] });
    expect(matchEntity({ commentContent: `${'x'.repeat(5000)}needle` }, regexRules).blocked).toBe(
      false,
    );
  });
});

describe('areaForPath', () => {
  it('maps known paths', () => {
    expect(areaForPath('/')).toBeNull();
    expect(areaForPath('/feed/trending')).toBe('trendingPage');
    expect(areaForPath('/shorts')).toBe('shortsPage');
    expect(areaForPath('/feed/trending/')).toBe('trendingPage');
    expect(areaForPath('/watch')).toBeNull();
  });

  it('treats individual Shorts as the Shorts area', () => {
    expect(areaForPath('/shorts/abcdefghijk')).toBe('shortsPage');
    expect(areaForPath('/shorts/abcdefghijk/')).toBe('shortsPage');
  });
});

describe('matchDirectNavigation', () => {
  it('blocks direct video navigation', () => {
    const rules = rulesWith({ videos: [{ id: 'dQw4w9WgXcQ', title: '' }] });
    const parsed = parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(matchDirectNavigation(parsed, '/watch', rules, defaultAreas()).blocked).toBe(true);
  });

  it('blocks direct channel navigation', () => {
    const rules = rulesWith({
      channels: [{ id: 'UCabcdefghijklmnopqrstuv', name: '', handle: '' }],
    });
    const parsed = parseYouTubeUrl('https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv');
    expect(
      matchDirectNavigation(parsed, '/channel/UCabcdefghijklmnopqrstuv', rules, defaultAreas())
        .blocked,
    ).toBe(true);
  });

  it('blocks enabled area pages', () => {
    const rules = rulesWith();
    const areas = { ...defaultAreas(), trendingPage: true };
    const parsed = parseYouTubeUrl('https://www.youtube.com/feed/trending');
    expect(matchDirectNavigation(parsed, '/feed/trending', rules, areas).blocked).toBe(true);
  });

  it('does not block disabled areas', () => {
    const rules = rulesWith();
    const parsed = parseYouTubeUrl('https://www.youtube.com/feed/trending');
    expect(matchDirectNavigation(parsed, '/feed/trending', rules, defaultAreas()).blocked).toBe(
      false,
    );
  });

  it('reports an enabled area before a blocked video on the same path', () => {
    const rules = rulesWith({ videos: [{ id: 'dQw4w9WgXcQ', title: '' }] });
    const areas = { ...defaultAreas(), shortsPage: true };
    const parsed = parseYouTubeUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ');
    expect(matchDirectNavigation(parsed, '/shorts/dQw4w9WgXcQ', rules, areas)).toEqual({
      blocked: true,
      reason: { kind: 'area', value: 'shortsPage' },
    });
    expect(matchDirectNavigation(parsed, '/shorts/dQw4w9WgXcQ', rules, defaultAreas())).toEqual({
      blocked: true,
      reason: { kind: 'video', value: 'dQw4w9WgXcQ' },
    });
  });
});
