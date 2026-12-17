import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addChannel } from '../src/options/channels';
import { defaultState } from '../src/shared/defaults';
import type { BlockerState } from '../src/shared/types';

const mocks = vi.hoisted(() => ({
  draft: undefined as unknown as BlockerState,
  dirty: { value: false },
  saved: { value: false },
  input: { value: '' },
  render: vi.fn(),
  setStatus: vi.fn(),
  resolveChannelMeta: vi.fn(),
}));

vi.mock('../src/options/dom', () => ({ setStatus: mocks.setStatus }));
vi.mock('../src/options/entity-table', () => ({
  createEntityPanel: () => ({ render: mocks.render, setFilter: vi.fn() }),
  removeLabelFor: (name: string) => name,
}));
vi.mock('../src/options/state', () => ({
  getDraft: () => mocks.draft,
  setDirty: (value: boolean) => {
    mocks.dirty.value = value;
  },
  draftMatchesSaved: () => mocks.saved.value,
}));
vi.mock('../src/shared/resolve', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/shared/resolve')>();
  return { ...actual, resolveChannelMeta: mocks.resolveChannelMeta };
});

describe('addChannel', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.draft = defaultState();
    mocks.dirty.value = false;
    mocks.saved.value = false;
    mocks.input.value = '';
    vi.stubGlobal('document', {
      getElementById: (id: string) => (id === 'channel-add' ? mocks.input : null),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('restores an existing name-only row when the handle lookup misses', async () => {
    mocks.draft.rules.channels.push({ id: '', name: 'Some Channel', handle: '' });
    mocks.input.value = 'Some Channel @missing';
    mocks.resolveChannelMeta.mockResolvedValue({ id: '', name: '', handle: 'missing' });
    mocks.saved.value = true;

    await addChannel();

    expect(mocks.draft.rules.channels).toEqual([{ id: '', name: 'Some Channel', handle: '' }]);
    expect(mocks.dirty.value).toBe(false);
    expect(mocks.setStatus).toHaveBeenLastCalledWith('channel-status', expect.any(String), false);
  });

  it('removes a new handle row and clears the dirty flag when the lookup misses', async () => {
    mocks.input.value = '@missing';
    mocks.resolveChannelMeta.mockResolvedValue({ id: '', name: '', handle: 'missing' });
    mocks.saved.value = true;

    await addChannel();

    expect(mocks.draft.rules.channels).toEqual([]);
    expect(mocks.dirty.value).toBe(false);
  });

  it('marks a channel id whose lookup returned no name as failed', async () => {
    const id = 'UC12345678901234567890';
    mocks.input.value = id;
    mocks.resolveChannelMeta.mockResolvedValue({ id, name: '', handle: '' });

    await addChannel();

    expect(mocks.draft.rules.channels).toEqual([{ id, name: '', handle: '', lookupFailed: true }]);
  });

  it('applies lookup metadata after the saved state replaces the draft', async () => {
    mocks.input.value = '@somechannel';
    mocks.resolveChannelMeta.mockImplementation(async () => {
      mocks.draft = structuredClone(mocks.draft);
      return { id: 'UC1', name: 'Name', handle: 'somechannel' };
    });

    await addChannel();

    expect(mocks.draft.rules.channels).toEqual([
      { id: 'UC1', name: 'Name', handle: 'somechannel' },
    ]);
  });

  it('ignores a second legacy add while the lookup is running', async () => {
    mocks.input.value = 'https://www.youtube.com/c/SomeChannel';
    let finish!: (meta: { id: string; name: string; handle: string }) => void;
    mocks.resolveChannelMeta.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );

    const first = addChannel();
    const second = addChannel();
    expect(mocks.resolveChannelMeta).toHaveBeenCalledTimes(1);

    finish({ id: 'UC12345678901234567890', name: 'Some Channel', handle: 'somechannel' });
    await Promise.all([first, second]);

    expect(mocks.draft.rules.channels).toEqual([
      { id: 'UC12345678901234567890', name: 'Some Channel', handle: 'somechannel' },
    ]);
    expect(mocks.setStatus).toHaveBeenLastCalledWith(
      'channel-status',
      expect.stringContaining('Some Channel'),
      true,
    );
  });
});
