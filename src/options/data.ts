import { type Backup, readBackup } from '../shared/backup';
import { mergeBlockTubeImport, parseBlockTubeBackup } from '../shared/blocktube';
import { t } from '../shared/i18n';
import { normalizeState, ruleCount } from '../shared/normalize';
import type { BlockerState } from '../shared/types';
import { byId, h } from '../shared/ui';
import { backfillMissing } from './backfill';
import { confirmAction } from './confirm';
import { setStatus } from './dom';
import { getDraft, isDirty, notify, setDirty, setDraft } from './state';

// A settings export is a few KB; anything this large is the wrong file and
// would freeze the page while it is parsed.
const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
// The page renders one row per entry, so even a file under the byte cap can
// freeze it. Real lists stay in the low thousands; this is a hard ceiling.
const MAX_IMPORT_ENTRIES = 10_000;

let exportUrl: string | null = null;

function releaseExportUrl(): void {
  if (!exportUrl) return;
  URL.revokeObjectURL(exportUrl);
  exportUrl = null;
}

export function exportSettings(): void {
  const blob = new Blob([JSON.stringify(normalizeState(getDraft()), null, 2)], {
    type: 'application/json',
  });
  releaseExportUrl();
  const url = URL.createObjectURL(blob);
  exportUrl = url;
  h('a', {
    href: url,
    download: `YouTubeMyTube-backup-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}.json`,
  }).click();
}

window.addEventListener('pagehide', releaseExportUrl);

// Shows when the last snapshot was taken and how much it holds. A backup with
// no rules is the same as none: there is nothing to restore.
export async function renderBackup(): Promise<void> {
  let backup: Backup | undefined;
  try {
    backup = await readBackup();
  } catch {
    backup = undefined;
  }
  const count = backup ? ruleCount(backup.state) : 0;
  const date = backup
    ? new Date(backup.savedAt).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';
  byId('backup-status').textContent =
    backup && count > 0 ? t('backupInfo', [date, String(count)]) : t('backupNone');
}

export async function restoreBackup(): Promise<void> {
  let backup: Backup | undefined;
  try {
    backup = await readBackup();
  } catch {
    backup = undefined;
  }
  if (!backup || ruleCount(backup.state) === 0) {
    setStatus('import-status', t('backupNone'), false);
    return;
  }
  // readBackup already normalized the snapshot; it restores as a draft so the
  // user can inspect it before saving.
  if (isDirty() && !(await confirmAction(t('restoreBackupTooltip')))) return;
  setDraft(backup.state);
  notify();
  setDirty(true);
  setStatus('import-status', t('backupRestored'), true);
  scheduleBackfill();
}

// `normalizeState` fills every missing section, so a native export only needs a
// rules object; older backups predate some of the lists.
function isBlockerState(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const rules = (value as { rules?: unknown }).rules;
  return Boolean(rules) && typeof rules === 'object' && !Array.isArray(rules);
}

function scheduleBackfill(): void {
  void backfillMissing().catch((error) => {
    console.error('Backfill failed', error);
  });
}

function exceedsEntryCap(state: BlockerState): boolean {
  return ruleCount(state) > MAX_IMPORT_ENTRIES;
}

export async function importSettings(file: File): Promise<void> {
  if (file.size > MAX_IMPORT_BYTES) {
    setStatus('import-status', t('importTooLarge'), false);
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    setStatus('import-status', t('importInvalidJson'), false);
    return;
  }

  const blocktube = parseBlockTubeBackup(parsed);
  if (blocktube) {
    const { state: merged, added } = mergeBlockTubeImport(getDraft(), blocktube);
    if (exceedsEntryCap(merged)) {
      setStatus('import-status', t('importTooLarge'), false);
      return;
    }
    merged.settings.onboardingComplete = true;
    setDraft(merged);
    notify();
    setDirty(true);
    const filters = t(added === 1 ? 'importFilterOne' : 'importFilterMany', String(added));
    const skipped = blocktube.skipped.length
      ? ` ${t('importSkipped', blocktube.skipped.map((key) => t(key)).join(', '))}`
      : '';
    setStatus('import-status', `${t('importBlockTube', filters)}${skipped}`, true);
    scheduleBackfill();
    return;
  }

  if (isBlockerState(parsed)) {
    const imported = normalizeState(parsed);
    if (exceedsEntryCap(imported)) {
      setStatus('import-status', t('importTooLarge'), false);
      return;
    }
    // A native import replaces the draft; a BlockTube backup merges into it.
    if (isDirty() && !(await confirmAction(t('confirmImport')))) return;
    imported.settings.onboardingComplete = true;
    setDraft(imported);
    notify();
    setDirty(true);
    setStatus('import-status', t('importNative'), true);
    scheduleBackfill();
    return;
  }

  setStatus('import-status', t('importUnknown'), false);
}
