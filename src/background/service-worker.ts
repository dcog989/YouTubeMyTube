import {
  backupState,
  readBackup,
  shouldSeedBackup,
  shouldSnapshot,
  writeBackup,
} from '../shared/backup';
import { MUTATE_REQUEST, OPEN_OPTIONS_REQUEST } from '../shared/constants';
import { defaultState } from '../shared/defaults';
import { applyDnrRules, buildDnrRules, ruleContentKey, sameRules } from '../shared/dnr';
import { applyMutation, isMutation } from '../shared/mutations';
import { normalizeState, ruleCount } from '../shared/normalize';
import { onInstalled, onRuntimeMessage, openOptionsPage } from '../shared/runtime';
import { readState, readStateConfirmed, saveState, seedState } from '../shared/state';
import type { BlockerState } from '../shared/types';

// Rules this browser rejected stay out of the plan until the worker restarts,
// so one permanently bad rule cannot force a full teardown on every sync.
const rejectedRuleKeys = new Set<string>();

async function doSync(): Promise<void> {
  const state = await readState();
  // Abort on a missing key: a transient empty read must not remove every rule.
  if (!state) return;
  const { rules: planned, dropped } = buildDnrRules(state);
  const addRules = planned.filter((rule) => !rejectedRuleKeys.has(ruleContentKey(rule)));
  const existing = await browser.declarativeNetRequest.getDynamicRules();
  if (sameRules(existing, addRules)) return;
  if (dropped > 0) {
    console.warn(
      `YouTubeMyTube: ${dropped} DNR rule(s) exceed the browser's rule limits and are enforced in-page only.`,
    );
  }
  const removeRuleIds = existing.map((rule) => rule.id);
  const failedRuleIds = await applyDnrRules(removeRuleIds, addRules, existing);
  if (failedRuleIds.length > 0) {
    const failed = new Set(failedRuleIds);
    for (const rule of addRules) {
      if (failed.has(rule.id)) rejectedRuleKeys.add(ruleContentKey(rule));
    }
    console.warn(
      `YouTubeMyTube: ${failedRuleIds.length} DNR rule(s) were rejected by the browser and skipped.`,
    );
  }
}

let syncQueue: Promise<void> = Promise.resolve();

function syncDynamicRules(): Promise<void> {
  syncQueue = syncQueue.then(doSync).catch((error) => {
    console.error('DNR sync failed', error);
  });
  return syncQueue;
}

// All stored-state writes funnel through this queue, making the worker the
// single serialized writer across contexts.
let writeQueue: Promise<unknown> = Promise.resolve();

function queueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => undefined);
  return run;
}

// An absent key survives the confirm only on a fresh or cleared store, and a
// save must still work there: fall back to the backup, then to defaults.
async function currentState(): Promise<BlockerState> {
  const state = await readStateConfirmed();
  if (state) return state;
  const fromBackup = backupState(await readBackup());
  if (fromBackup) return fromBackup;
  console.warn('YouTubeMyTube: no stored state; writing this mutation from defaults.');
  return defaultState();
}

async function handleMutation(mutation: unknown): Promise<BlockerState | null> {
  if (!isMutation(mutation)) return null;
  try {
    return await queueWrite(async () => {
      const current = await currentState();
      // applyMutation mutates in place; keep `current` as the pre-write state
      // for the backup snapshot.
      const next = applyMutation(structuredClone(current), mutation);
      if (!next) return null;
      const normalized = normalizeState(next);
      // Keep the last state that still had rules so an accidental or buggy
      // wipe is recoverable from the options page.
      const backup = await readBackup();
      const snapshotted = shouldSnapshot(current, backup);
      if (snapshotted) {
        await writeBackup(current);
      }
      await saveState(normalized);
      if (!snapshotted && shouldSeedBackup(normalized, backup)) {
        await writeBackup(normalized);
      }
      await syncDynamicRules();
      return normalized;
    });
  } catch (error) {
    console.error('Mutation failed', error);
    return null;
  }
}

onRuntimeMessage((message, sender, sendResponse) => {
  // Other extensions can send runtime messages too; only the extension's own
  // pages and content scripts may mutate the stored state.
  if (sender.id !== browser.runtime.id) return;
  if (!message || typeof message !== 'object') return;
  const type = (message as { type?: unknown }).type;
  if (type === MUTATE_REQUEST) {
    void handleMutation((message as { mutation?: unknown }).mutation).then((state) =>
      sendResponse(state),
    );
    return true;
  }
  if (type === OPEN_OPTIONS_REQUEST) {
    openOptionsPage();
    return;
  }
});

onInstalled((details) => {
  // Only a first install may write defaults. On update the storage backend can
  // transiently read as empty, and seeding would replace the user's rules with
  // defaults; the sync below runs from worker startup anyway.
  if (details.reason !== 'install') return;
  void queueWrite(seedState)
    .then(() => syncDynamicRules())
    .catch((error) => console.error('Default seed failed', error));
  openOptionsPage();
});

async function recoverBackup(): Promise<void> {
  // Only a confirmed-absent state is restored: an empty but present state is
  // the user's own doing and must not be silently undone.
  if (await readStateConfirmed()) return;
  const backup = await readBackup();
  if (!backup || ruleCount(backup.state) === 0) return;
  await saveState(backup.state);
}

async function startup(): Promise<void> {
  // Recovery shares the write queue with mutations: a save that arrives while
  // the worker starts must not be overwritten by the older backup.
  try {
    await queueWrite(recoverBackup);
  } catch (error) {
    console.error('Backup recovery failed', error);
  }
  await syncDynamicRules();
}

void startup();
