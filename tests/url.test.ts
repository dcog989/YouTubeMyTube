import { describe, expect, it } from 'vitest';
import {
  isMixPlaylistUrl,
  isMixWatchUrl,
  mixPlaylistId,
  parseYouTubeUrl,
  splitChannelLabel,
} from '../src/shared/url';

describe('splitChannelLabel', () => {
  it('splits a trailing handle from a channel label', () => {
    expect(splitChannelLabel('7NEWS Australia   @7news')).toEqual({
      name: '7NEWS Australia',
      handle: '7news',
    });
    expect(splitChannelLabel('Some Channel @Handle')).toEqual({
      name: 'Some Channel',
      handle: 'handle',
    });
  });

  it('leaves a label without a separate handle alone', () => {
    expect(splitChannelLabel('Some Channel')).toEqual({ name: 'Some Channel', handle: '' });
    expect(splitChannelLabel('mail@example.com')).toEqual({ name: 'mail@example.com', handle: '' });
    expect(splitChannelLabel('  padded  ')).toEqual({ name: 'padded', handle: '' });
  });
});

describe('parseYouTubeUrl', () => {
  it('parses watch URLs', () => {
    const parsed = parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s');
    expect(parsed.kind).toBe('video');
    expect(parsed.videoId).toBe('dQw4w9WgXcQ');
  });

  it('parses relative and trailing-slash watch URLs', () => {
    expect(parseYouTubeUrl('/watch?v=abcdefghijk').videoId).toBe('abcdefghijk');
    expect(parseYouTubeUrl('https://www.youtube.com/watch/?v=abcdefghijk').videoId).toBe(
      'abcdefghijk',
    );
  });

  it('parses YouTube Music watch URLs', () => {
    expect(parseYouTubeUrl('https://music.youtube.com/watch?v=abcdefghijk')).toMatchObject({
      kind: 'video',
      videoId: 'abcdefghijk',
    });
  });

  it('parses scheme-less YouTube links', () => {
    expect(parseYouTubeUrl('youtube.com/watch?v=dQw4w9WgXcQ')).toMatchObject({
      kind: 'video',
      videoId: 'dQw4w9WgXcQ',
    });
    expect(parseYouTubeUrl('m.youtube.com/@SomeHandle')).toMatchObject({
      kind: 'handle',
      handle: 'SomeHandle',
    });
    expect(parseYouTubeUrl('youtu.be/dQw4w9WgXcQ')).toMatchObject({
      kind: 'video',
      videoId: 'dQw4w9WgXcQ',
    });
  });

  it('parses youtu.be short links', () => {
    expect(parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?t=10s')).toMatchObject({
      kind: 'video',
      videoId: 'dQw4w9WgXcQ',
    });
    expect(parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ/')).toMatchObject({
      kind: 'video',
      videoId: 'dQw4w9WgXcQ',
    });
    expect(parseYouTubeUrl('https://youtu.be/').kind).toBe('other');
  });

  it('parses shorts, live and embed URLs', () => {
    expect(parseYouTubeUrl('https://m.youtube.com/shorts/abcdefghijk')).toMatchObject({
      kind: 'shorts',
      videoId: 'abcdefghijk',
    });
    expect(parseYouTubeUrl('https://www.youtube.com/live/abcdefghijk').videoId).toBe('abcdefghijk');
    expect(parseYouTubeUrl('https://www.youtube.com/embed/abcdefghijk').videoId).toBe(
      'abcdefghijk',
    );
  });

  it('rejects short links and routes without a full video id', () => {
    expect(parseYouTubeUrl('https://youtu.be/nope').kind).toBe('other');
    expect(parseYouTubeUrl('https://www.youtube.com/shorts/abc').kind).toBe('other');
    expect(parseYouTubeUrl('https://www.youtube.com/watch?v=abc').kind).toBe('other');
  });

  it('parses channel and handle URLs', () => {
    expect(
      parseYouTubeUrl('https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv').channelId,
    ).toBe('UCabcdefghijklmnopqrstuv');
    expect(parseYouTubeUrl('https://www.youtube.com/@SomeHandle/videos')).toMatchObject({
      kind: 'handle',
      handle: 'SomeHandle',
    });
  });

  it('rejects channel paths that are not channel ids', () => {
    expect(parseYouTubeUrl('https://www.youtube.com/channel/foo').kind).toBe('other');
  });

  it('rejects handles that are too short to exist', () => {
    expect(parseYouTubeUrl('https://www.youtube.com/@a').kind).toBe('other');
  });

  it('ignores non-YouTube hosts', () => {
    expect(parseYouTubeUrl('https://example.com/watch?v=abc').kind).toBe('other');
  });
});

describe('mix playlists', () => {
  it('reads the RD list from a watch URL', () => {
    const url = 'https://www.youtube.com/watch?v=5VUX2v0C1E8&list=RD5VUX2v0C1E8&start_radio=1';

    expect(mixPlaylistId(url)).toBe('RD5VUX2v0C1E8');
    // YouTube puts this list on every search result and recommendation link,
    // so a radio seeded by the video on screen is a plain watch.
    expect(isMixWatchUrl(url)).toBe(false);
  });

  it('treats a radio seeded by another video as a mix', () => {
    expect(
      isMixWatchUrl('https://www.youtube.com/watch?v=5VUX2v0C1E8&list=RDxr2m9z0qnqk&start_radio=1'),
    ).toBe(true);
    expect(
      isMixWatchUrl('https://www.youtube.com/watch?v=5VUX2v0C1E8&list=RDATfpY2xhc3NpYyB0cmFuY2U'),
    ).toBe(true);
  });

  it('recognises the Google Music mix prefix', () => {
    const list = 'RDGMEM6ijAnFTG9nX1G-kbWBUCJAVMxr2m9z0qnqk';
    const url = `https://www.youtube.com/watch?v=xr2m9z0qnqk&list=${list}&start_radio=1&pp=abc`;

    expect(mixPlaylistId(url)).toBe(list);
    expect(isMixWatchUrl(url)).toBe(true);
  });

  it('ignores user playlists and URLs without a list', () => {
    expect(isMixWatchUrl('https://www.youtube.com/watch?v=5VUX2v0C1E8&list=PL5VUX2v0C1E8')).toBe(
      false,
    );
    expect(isMixWatchUrl('https://www.youtube.com/watch?v=5VUX2v0C1E8&start_radio=1')).toBe(false);
    expect(mixPlaylistId('https://www.youtube.com/watch?v=5VUX2v0C1E8')).toBeNull();
  });

  it('distinguishes full mix pages from user playlists', () => {
    expect(isMixPlaylistUrl('https://www.youtube.com/playlist?list=RDabc')).toBe(true);
    expect(isMixPlaylistUrl('https://www.youtube.com/playlist/?list=RDabc')).toBe(true);
    expect(isMixPlaylistUrl('https://www.youtube.com/playlist?list=PLabc')).toBe(false);
    expect(isMixPlaylistUrl('https://www.youtube.com/watch?v=abc&list=RDabc')).toBe(false);
  });

  it('ignores non-YouTube hosts', () => {
    expect(mixPlaylistId('https://example.com/watch?v=abc&list=RDabc')).toBeNull();
    expect(isMixWatchUrl('https://example.com/watch?v=abc&list=RDabc')).toBe(false);
  });
});
