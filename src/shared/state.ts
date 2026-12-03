import { STATE_KEY } from './constants';
import { defaultState } from './defaults';
import { normalizeState } from './normalize';
import { delay, getStored, setStored } from './storage-ext';
import type { BlockerState } from './types';

export async function readState(): Promise<BlockerState | undefined> {
  const stored = await getStored<unknown>(STATE_KEY);
  if (stored === undefined) return undefined;
  return normalizeState(stored);
}

// Firefox can resolve a read with no value while the storage backend is still
// starting (bug 1543880, bug 1885297), so an absent key is confirmed before a
// caller treats the store as new.
const ABSENT_STATE_CONFIRM_MS = 250;

export async function readStateConfirmed(): Promise<BlockerState | undefined> {
  const state = await readState();
  if (state) return state;
  await delay(ABSENT_STATE_CONFIRM_MS);
  return readState();
}

export async function loadState(): Promise<BlockerState> {
  try {
    return (await readState()) ?? defaultState();
  } catch {
    // The storage API can be unavailable during startup; content scripts
    // re-read on navigation/visibility, so a transient failure must not abort.
    return defaultState();
  }
}

// The service worker is the single writer; UI surfaces route mutations through
// MUTATE_REQUEST (see requestMutation) so read-modify-write is serialized.
export async function saveState(state: BlockerState): Promise<void> {
  await setStored({ [STATE_KEY]: state });
}

// Writes defaults when the key is absent. Call this on a first install only:
// on update an absent read can be a storage backend that has not finished
// starting, and writing defaults would replace the user's real rules.
export async function seedState(): Promise<void> {
  let stored: unknown;
  try {
    stored = await getStored<unknown>(STATE_KEY);
  } catch {
    return;
  }
  if (stored === undefined) {
    await saveState(defaultState());
  }
}

export function onLocalStorageChanged(listener: (newValue: unknown) => void): void {
  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    const change = changes[STATE_KEY];
    if (!change) return;
    listener(change.newValue);
  });
}
