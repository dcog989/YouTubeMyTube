import { describe, expect, it } from 'vitest';
import {
  applyChannelIdEdit,
  applyVideoIdEdit,
  channelAddStep,
  pendingChannel,
} from '../src/options/lookup';

const before = { id: '', name: '', handle: 'somechannel' };
const stored = { id: '', name: '', handle: 'somechannel' };
const emptyMeta = { id: '', name: '', handle: '' };

describe('channelAddStep', () => {
  it('discards an entry that left the draft', () => {
    expect(channelAddStep(undefined, before, 'somechannel', emptyMeta)).toBe('stale');
  });

  it('discards an entry the user edited during the lookup', () => {
    expect(channelAddStep({ ...stored, id: 'UCmanual' }, before, 'somechannel', emptyMeta)).toBe(
      'stale',
    );
    expect(channelAddStep({ ...stored, name: 'Edited' }, before, 'somechannel', emptyMeta)).toBe(
      'stale',
    );
    expect(channelAddStep({ ...stored, handle: 'other' }, before, 'somechannel', emptyMeta)).toBe(
      'stale',
    );
  });

  it('removes a handle that was not found', () => {
    expect(channelAddStep({ ...stored }, before, 'somechannel', emptyMeta)).toBe('not-found');
  });

  it('applies a resolved channel or a name-only add', () => {
    expect(
      channelAddStep({ ...stored }, before, 'somechannel', {
        id: 'UC1',
        name: 'Name',
        handle: 'somechannel',
      }),
    ).toBe('apply');
    const nameOnly = { id: '', name: 'Music', handle: '' };
    expect(channelAddStep({ ...nameOnly }, nameOnly, '', emptyMeta)).toBe('apply');
  });
});

describe('pendingChannel', () => {
  it('finds the pending row after the rules object is replaced', () => {
    const channels = [{ id: '', name: '', handle: 'somechannel' }];
    const cloned = structuredClone(channels);
    expect(pendingChannel(cloned, before)).toBe(cloned[0]);
  });

  it('returns undefined when the row was edited or removed', () => {
    expect(pendingChannel([{ ...stored, handle: 'other' }], before)).toBeUndefined();
    expect(pendingChannel([], before)).toBeUndefined();
  });
});

const channel = { id: 'UC12345678901234567890', name: 'Name', handle: 'name' };

describe('applyChannelIdEdit', () => {
  it('ignores a partial id and a foreign URL', () => {
    expect(applyChannelIdEdit({ ...channel }, 'UC123')).toBe(false);
    expect(applyChannelIdEdit({ ...channel }, 'https://example.com/@name')).toBe(false);
    expect(applyChannelIdEdit({ ...channel }, 'https://www.youtube.com/watch?v=abcdefghijk')).toBe(
      false,
    );
  });

  it('keeps the metadata when the value names the same channel', () => {
    const entry = { ...channel };
    expect(
      applyChannelIdEdit(entry, 'https://www.youtube.com/channel/UC12345678901234567890'),
    ).toBe(false);
    expect(applyChannelIdEdit(entry, 'https://www.youtube.com/@name')).toBe(false);
    expect(entry).toEqual(channel);
  });

  it('replaces the identity and drops the old metadata', () => {
    const entry = { ...channel, lookupFailed: true };
    expect(applyChannelIdEdit(entry, 'https://www.youtube.com/@other')).toBe(true);
    expect(entry).toEqual({ id: '', name: '', handle: 'other' });
  });
});

describe('applyVideoIdEdit', () => {
  it('ignores a partial value', () => {
    const entry = { id: 'abcdefghijk', title: 'Title' };
    expect(applyVideoIdEdit(entry, 'abc')).toBe(false);
    expect(entry.title).toBe('Title');
  });

  it('takes the id from a URL and drops the old title', () => {
    const entry = { id: 'abcdefghijk', title: 'Title' };
    expect(applyVideoIdEdit(entry, 'https://www.youtube.com/shorts/ABCDEFGHIJK')).toBe(true);
    expect(entry).toEqual({ id: 'ABCDEFGHIJK', title: '' });
  });

  it('keeps the title when the id is unchanged', () => {
    const entry = { id: 'abcdefghijk', title: 'Title' };
    expect(applyVideoIdEdit(entry, 'https://youtu.be/abcdefghijk')).toBe(false);
    expect(entry.title).toBe('Title');
  });
});
