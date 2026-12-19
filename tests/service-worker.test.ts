import { afterEach, describe, expect, it, vi } from 'vitest';
import { MUTATE_REQUEST, OPEN_OPTIONS_REQUEST } from '../src/shared/constants';
import { defaultState } from '../src/shared/defaults';
import type { BlockerState } from '../src/shared/types';

const VIDEO_A = 'aaaaaaaaaaa';
const VIDEO_B = 'bbbbbbbbbbb';
const VIDEO_C = 'ccccccccccc';

interface Rule {
  id: number;
  [key: string]: unknown;
}

type MessageListener = (
  message: unknown,
  sender: unknown,
  sendResponse: (response?: unknown) => void,
) => unknown;

type InstalledListener = (details: { reason: string }) => void;

interface MockBrowser {
  dynamicRules: Rule[];
  stateWrites: string[][];
  updates: Array<{ removeRuleIds?: number[]; addRules?: Rule[] }>;
  listeners: MessageListener[];
  installedListeners: InstalledListener[];
  set: ReturnType<typeof vi.fn>;
  updateDynamicRules: ReturnType<typeof vi.fn>;
  openOptionsPage: ReturnType<typeof vi.fn>;
}

function installBrowser(options: {
  state?: BlockerState;
  backup?: { state: BlockerState; savedAt: number };
  reject?: (rule: Rule) => boolean;
}): MockBrowser {
  const store: Record<string, unknown> = {};
  if (options.state) store.state = options.state;
  if (options.backup) store.backup = options.backup;

  const dynamicRules: Rule[] = [];
  const stateWrites: string[][] = [];
  const updates: MockBrowser['updates'] = [];
  const listeners: MessageListener[] = [];
  const installedListeners: InstalledListener[] = [];

  const get = vi.fn(async (key: string) => (key in store ? { [key]: store[key] } : {}));
  const set = vi.fn(async (values: Record<string, unknown>) => {
    stateWrites.push(Object.keys(values));
    Object.assign(store, values);
  });
  const getDynamicRules = vi.fn(async () => dynamicRules.map((rule) => ({ ...rule })));
  const updateDynamicRules = vi.fn(
    async (update: { removeRuleIds?: number[]; addRules?: Rule[] }) => {
      const { removeRuleIds = [], addRules = [] } = update;
      updates.push(update);
      // Match the real API: validate the whole batch before changing anything.
      if (addRules.some((rule) => options.reject?.(rule) === true)) {
        throw new Error('rule rejected');
      }
      for (const id of removeRuleIds) {
        const index = dynamicRules.findIndex((rule) => rule.id === id);
        if (index !== -1) dynamicRules.splice(index, 1);
      }
      dynamicRules.push(...addRules);
    },
  );

  const openOptionsPage = vi.fn();
  vi.stubGlobal('browser', {
    storage: { local: { get, set } },
    declarativeNetRequest: { getDynamicRules, updateDynamicRules },
    runtime: {
      id: 'test-extension',
      onMessage: { addListener: (listener: MessageListener) => listeners.push(listener) },
      onInstalled: {
        addListener: (listener: InstalledListener) => installedListeners.push(listener),
      },
      openOptionsPage,
    },
  });

  return {
    dynamicRules,
    stateWrites,
    updates,
    listeners,
    installedListeners,
    set,
    updateDynamicRules,
    openOptionsPage,
  };
}

function stateWith(ids: string[]): BlockerState {
  const state = defaultState();
  state.rules.videos = ids.map((id) => ({ id, title: '' }));
  return state;
}

function waitFor(check: () => void): Promise<void> {
  return vi.waitFor(check, { timeout: 2000, interval: 20 });
}

async function startWorker(): Promise<void> {
  await import('../src/background/service-worker');
}

async function sendMutation(mock: MockBrowser, mutation: unknown): Promise<unknown> {
  const listener = mock.listeners[0];
  if (!listener) throw new Error('worker did not register a message listener');
  return new Promise((resolve) => {
    listener({ type: MUTATE_REQUEST, mutation }, { id: 'test-extension' }, resolve);
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('service worker', () => {
  it('keeps the stored state and skips backup recovery when the key is present', async () => {
    const mock = installBrowser({
      state: stateWith([VIDEO_A]),
      backup: { state: stateWith([VIDEO_B]), savedAt: 1 },
    });

    await startWorker();
    await waitFor(() => expect(mock.updateDynamicRules).toHaveBeenCalled());

    expect(mock.set).not.toHaveBeenCalled();
    expect(JSON.stringify(mock.dynamicRules)).toContain(VIDEO_A);
    expect(JSON.stringify(mock.dynamicRules)).not.toContain(VIDEO_B);
  });

  it('restores a confirmed-absent state from the backup before syncing', async () => {
    const mock = installBrowser({ backup: { state: stateWith([VIDEO_A]), savedAt: 1 } });

    await startWorker();
    await waitFor(() => {
      expect(mock.stateWrites).toEqual([['state']]);
      expect(JSON.stringify(mock.dynamicRules)).toContain(VIDEO_A);
    });
  });

  it('writes the backup before the state and installs the mutation rules', async () => {
    const mock = installBrowser({ state: stateWith([VIDEO_A]) });

    await startWorker();
    await waitFor(() => expect(mock.updateDynamicRules).toHaveBeenCalled());
    const saved = await sendMutation(mock, {
      kind: 'blockVideo',
      entry: { id: VIDEO_B, title: '' },
    });

    expect(mock.stateWrites).toEqual([['backup'], ['state']]);
    expect(mock.set).toHaveBeenNthCalledWith(1, {
      backup: { state: stateWith([VIDEO_A]), savedAt: expect.any(Number) },
    });
    expect(saved).toMatchObject({ rules: { videos: [{ id: VIDEO_A }, { id: VIDEO_B }] } });
    expect(JSON.stringify(mock.dynamicRules)).toContain(VIDEO_B);
  });

  it('removes every rule when blocking is disabled', async () => {
    const state = stateWith([]);
    state.settings.enabled = false;
    const mock = installBrowser({ state });
    mock.dynamicRules.push({
      id: 1,
      priority: 2,
      action: { type: 'block' },
      condition: { urlFilter: '||youtube.com/embed/x^', resourceTypes: ['sub_frame'] },
    });

    await startWorker();
    await waitFor(() => expect(mock.dynamicRules).toHaveLength(0));
  });

  it('does not reinstall a rule the browser rejected on the next sync', async () => {
    const mock = installBrowser({
      state: stateWith([VIDEO_A]),
      reject: (rule) => JSON.stringify(rule).includes(VIDEO_A),
    });

    await startWorker();
    await sendMutation(mock, { kind: 'blockVideo', entry: { id: VIDEO_B, title: '' } });
    expect(JSON.stringify(mock.dynamicRules)).not.toContain(VIDEO_A);
    expect(JSON.stringify(mock.dynamicRules)).toContain(VIDEO_B);

    mock.updates.length = 0;
    await sendMutation(mock, { kind: 'blockVideo', entry: { id: VIDEO_C, title: '' } });
    expect(JSON.stringify(mock.updates)).not.toContain(VIDEO_A);
    expect(JSON.stringify(mock.dynamicRules)).toContain(VIDEO_C);

    mock.updates.length = 0;
    const shifted = stateWith([VIDEO_A, VIDEO_B, VIDEO_C]);
    shifted.areas.trendingPage = true;
    await sendMutation(mock, { kind: 'replaceState', state: shifted });
    expect(JSON.stringify(mock.updates)).not.toContain(VIDEO_A);
    expect(JSON.stringify(mock.dynamicRules)).toContain(VIDEO_B);
    expect(JSON.stringify(mock.dynamicRules)).toContain('https://www.youtube.com/');
  });

  it('ignores a mutation from another extension', async () => {
    const mock = installBrowser({ state: stateWith([VIDEO_A]) });

    await startWorker();
    await waitFor(() => expect(mock.updateDynamicRules).toHaveBeenCalled());
    const listener = mock.listeners[0];
    if (!listener) throw new Error('worker did not register a message listener');

    const respond = vi.fn();
    listener(
      { type: MUTATE_REQUEST, mutation: { kind: 'blockVideo', entry: { id: VIDEO_B, title: '' } } },
      { id: 'other-extension' },
      respond,
    );
    await Promise.resolve();

    expect(respond).not.toHaveBeenCalled();
    expect(mock.set).not.toHaveBeenCalled();
    expect(JSON.stringify(mock.dynamicRules)).not.toContain(VIDEO_B);
  });

  it('opens the options page when an extension page asks', async () => {
    const mock = installBrowser({ state: stateWith([VIDEO_A]) });

    await startWorker();
    await waitFor(() => expect(mock.updateDynamicRules).toHaveBeenCalled());
    const listener = mock.listeners[0];
    if (!listener) throw new Error('worker did not register a message listener');

    listener({ type: OPEN_OPTIONS_REQUEST }, { id: 'test-extension' }, vi.fn());

    expect(mock.openOptionsPage).toHaveBeenCalledTimes(1);
  });

  it('does not seed defaults on update', async () => {
    const mock = installBrowser({});
    await startWorker();

    mock.installedListeners[0]?.({ reason: 'update' });
    await Promise.resolve();

    expect(mock.set).not.toHaveBeenCalled();
  });

  it('seeds defaults on install', async () => {
    const mock = installBrowser({});
    await startWorker();

    mock.installedListeners[0]?.({ reason: 'install' });

    await waitFor(() => expect(mock.set).toHaveBeenCalledWith({ state: defaultState() }));
  });
});
