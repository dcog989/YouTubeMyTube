import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addVideo } from '../src/options/videos';
import { defaultState } from '../src/shared/defaults';
import type { BlockerState } from '../src/shared/types';

const mocks = vi.hoisted(() => ({
  draft: undefined as unknown as BlockerState,
  dirty: { value: false },
  input: { value: '' },
  render: vi.fn(),
  setStatus: vi.fn(),
  resolveVideoTitle: vi.fn(),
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
}));
vi.mock('../src/shared/resolve', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/shared/resolve')>();
  return { ...actual, resolveVideoTitle: mocks.resolveVideoTitle };
});

describe('addVideo', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.draft = defaultState();
    mocks.dirty.value = false;
    mocks.input.value = '';
    vi.stubGlobal('document', {
      getElementById: (id: string) => (id === 'video-add' ? mocks.input : null),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('applies the title after the saved state replaces the draft', async () => {
    mocks.input.value = 'abcdefghijk';
    mocks.resolveVideoTitle.mockImplementation(async () => {
      mocks.draft = structuredClone(mocks.draft);
      return 'A Title';
    });

    await addVideo();

    expect(mocks.draft.rules.videos).toEqual([{ id: 'abcdefghijk', title: 'A Title' }]);
  });

  it('marks a missing title as a failed lookup', async () => {
    mocks.input.value = 'abcdefghijk';
    mocks.resolveVideoTitle.mockResolvedValue('');

    await addVideo();

    expect(mocks.draft.rules.videos).toEqual([
      { id: 'abcdefghijk', title: '', lookupFailed: true },
    ]);
  });

  it('drops the title when the row was removed during the lookup', async () => {
    mocks.input.value = 'abcdefghijk';
    mocks.resolveVideoTitle.mockImplementation(async () => {
      mocks.draft.rules.videos.splice(0, 1);
      return 'A Title';
    });

    await addVideo();

    expect(mocks.draft.rules.videos).toEqual([]);
    expect(mocks.setStatus).toHaveBeenLastCalledWith('video-status', '', true);
  });
});
