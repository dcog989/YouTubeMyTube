import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  beginSave,
  commit,
  discardChanges,
  draftMatchesSaved,
  failSave,
  finishSave,
  getDraft,
  handleExternalChange,
  isDirty,
  isSaving,
  notify,
  reloadExternal,
  setDirty,
  subscribe,
} from '../src/options/state';
import { defaultState } from '../src/shared/defaults';
import type { BlockerState } from '../src/shared/types';

interface StubElement {
  hidden: boolean;
  disabled: boolean;
  offsetWidth: number;
  classList: { add: () => void; remove: () => void; toggle: () => void };
}

const mocks = vi.hoisted(() => {
  const elements = new Map<string, StubElement>();
  return {
    elements,
    byId: (id: string): StubElement => {
      const existing = elements.get(id);
      if (existing) return existing;
      const element: StubElement = {
        hidden: false,
        disabled: false,
        offsetWidth: 0,
        classList: { add: vi.fn(), remove: vi.fn(), toggle: vi.fn() },
      };
      elements.set(id, element);
      return element;
    },
  };
});

vi.mock('../src/shared/ui', () => ({ byId: mocks.byId }));

function withVideo(state: BlockerState, id: string): BlockerState {
  state.rules.videos.push({ id, title: '' });
  return state;
}

describe('options draft saving', () => {
  beforeEach(() => {
    mocks.elements.clear();
    commit(defaultState());
    setDirty(false);
  });

  it('reports when the draft matches the saved snapshot again', () => {
    commit(defaultState());
    expect(draftMatchesSaved()).toBe(true);
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    expect(draftMatchesSaved()).toBe(false);
    getDraft().rules.videos.splice(0, 1);
    expect(draftMatchesSaved()).toBe(true);
  });

  it('lets the caller clear the dirty flag when the draft matches the worker write', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);
    const sent = structuredClone(getDraft());

    beginSave();
    handleExternalChange(structuredClone(sent));

    expect(finishSave(sent)).toBe(true);
    expect(getDraft().rules.videos).toHaveLength(1);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);
  });

  it('keeps the draft when it changes during the save', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);
    const sent = structuredClone(getDraft());

    beginSave();
    handleExternalChange(structuredClone(sent));
    getDraft().rules.videos.push({ id: 'bbbbbbbbbbb', title: '' });

    expect(finishSave(sent)).toBe(false);
    expect(getDraft().rules.videos).toHaveLength(2);
  });

  it('discards to another tab write when the draft conflicted with it', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: 'mine' });
    setDirty(true);

    handleExternalChange(withVideo(defaultState(), 'zzzzzzzzzzz'));
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(false);

    discardChanges();

    expect(getDraft().rules.videos).toEqual([{ id: 'zzzzzzzzzzz', title: '' }]);
    expect(isDirty()).toBe(false);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);
  });

  it('discards to the saved snapshot when no external write arrived', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);

    discardChanges();

    expect(getDraft().rules.videos).toEqual([]);
    expect(isDirty()).toBe(false);
  });

  it('absorbs an onboarding-only write and keeps unsaved edits', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'ccccccccccc', title: '' });
    setDirty(true);
    const incoming = defaultState();
    incoming.settings.onboardingComplete = true;

    handleExternalChange(incoming);

    expect(getDraft().settings.onboardingComplete).toBe(true);
    expect(getDraft().rules.videos).toHaveLength(1);
    expect(isDirty()).toBe(true);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);
  });

  it('shows the conflict when a save fails after another tab wrote', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);

    beginSave();
    handleExternalChange(withVideo(defaultState(), 'zzzzzzzzzzz'));
    failSave();

    expect(isSaving()).toBe(false);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(false);
    expect(getDraft().rules.videos).toHaveLength(1);
  });

  it('keeps the saved draft and shows the conflict when another tab wrote during the save', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);
    const sent = structuredClone(getDraft());

    beginSave();
    handleExternalChange(withVideo(defaultState(), 'zzzzzzzzzzz'));

    expect(finishSave(sent)).toBe(true);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(false);
    expect(getDraft()).toEqual(sent);
  });

  it('reloads the external write and hides the banner when there is none', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);

    handleExternalChange(withVideo(defaultState(), 'zzzzzzzzzzz'));
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(false);

    reloadExternal();
    expect(getDraft().rules.videos).toEqual([{ id: 'zzzzzzzzzzz', title: '' }]);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);

    reloadExternal();
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);
  });

  it('ignores a write that matches the saved snapshot', () => {
    commit(defaultState());

    handleExternalChange(defaultState());

    expect(isDirty()).toBe(false);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);
    expect(getDraft()).toEqual(defaultState());
  });

  it('keeps save and discard disabled when editing during a save', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);
    const sent = structuredClone(getDraft());

    beginSave();
    getDraft().rules.videos.push({ id: 'bbbbbbbbbbb', title: '' });
    setDirty(true);

    expect(mocks.byId('save').disabled).toBe(true);
    expect(mocks.byId('discard').disabled).toBe(true);
    expect(finishSave(sent)).toBe(false);
    setDirty(true);
    expect(mocks.byId('save').disabled).toBe(false);
    expect(mocks.byId('discard').disabled).toBe(false);
  });

  it('clears a conflict that existed before a successful save', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);
    handleExternalChange(withVideo(defaultState(), 'zzzzzzzzzzz'));
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(false);

    const sent = structuredClone(getDraft());
    beginSave();
    expect(finishSave(sent)).toBe(true);

    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);
    reloadExternal();
    expect(getDraft().rules.videos).toEqual([{ id: 'aaaaaaaaaaa', title: '' }]);
  });

  it('clears a stale conflict when the saved echo arrives after the save', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);
    const sent = structuredClone(getDraft());
    beginSave();
    handleExternalChange(withVideo(defaultState(), 'zzzzzzzzzzz'));

    expect(finishSave(sent)).toBe(true);
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(false);

    handleExternalChange(structuredClone(sent));
    expect(mocks.elements.get('conflict-warning')?.hidden).toBe(true);
  });

  it('clears dirty before notifying adopt listeners', () => {
    commit(defaultState());
    getDraft().rules.videos.push({ id: 'aaaaaaaaaaa', title: '' });
    setDirty(true);
    let dirtyDuringNotify: boolean | null = null;
    subscribe(() => {
      dirtyDuringNotify = isDirty();
    });

    discardChanges();

    expect(dirtyDuringNotify).toBe(false);
  });

  it('notifies subscribers', () => {
    const listener = vi.fn();
    subscribe(listener);

    notify();

    expect(listener).toHaveBeenCalledOnce();
  });
});
