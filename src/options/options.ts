import { defaultState } from '../shared/defaults';
import { localizeDocument, t } from '../shared/i18n';
import { normalizeState } from '../shared/normalize';
import { hasYouTubeAccess } from '../shared/permissions';
import { requestMutation } from '../shared/runtime';
import { onLocalStorageChanged, readStateConfirmed } from '../shared/state';
import { applyTheme, isTheme } from '../shared/theme';
import type { BlockerState } from '../shared/types';
import { byId } from '../shared/ui';
import { buildAreas, syncAreas } from './areas';
import { backfillMissing } from './backfill';
import { addChannel, renderChannels, setChannelFilter, wireChannelSort } from './channels';
import { confirmAction, wireConfirm } from './confirm';
import { updateCounts } from './counts';
import { exportSettings, importSettings, renderBackup, restoreBackup } from './data';
import { selectPanel, setStatus } from './dom';
import { syncPatternEditors, wirePatternEditors } from './patterns';
import {
  beginSave,
  commit,
  discardChanges,
  failSave,
  finishSave,
  getDraft,
  handleExternalChange,
  isDirty,
  isSaving,
  notify,
  reloadExternal,
  setDirty,
  setDraft,
  subscribe,
} from './state';
import { testText, testUrl } from './tester';
import { addVideo, renderVideos, setVideoFilter, wireVideoSort } from './videos';

function syncThemeButtons(): void {
  const theme = getDraft().settings.theme;
  document.querySelectorAll<HTMLButtonElement>('.theme-btn').forEach((button) => {
    const active = button.dataset.theme === theme;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function populate(): void {
  applyTheme(getDraft().settings.theme);
  syncThemeButtons();
  syncOnboarding();
  byId<HTMLInputElement>('enabled').checked = getDraft().settings.enabled;
  byId<HTMLInputElement>('audit-comments').checked = getDraft().settings.auditComments;
  syncPatternEditors();
  syncAreas();
  renderChannels();
  renderVideos();
  void renderBackup();
}

function syncOnboarding(): void {
  byId('onboarding').hidden = getDraft().settings.onboardingComplete;
}

async function syncPermissionWarning(): Promise<void> {
  byId('permission-warning').hidden = await hasYouTubeAccess();
}

function dismissOnboarding(): void {
  getDraft().settings.onboardingComplete = true;
  syncOnboarding();
  setDirty(true);
}

function selectPanelWithCounts(name: string): void {
  selectPanel(name);
  updateCounts();
}

function wireStatic(): void {
  wireConfirm();
  document.querySelectorAll<HTMLButtonElement>('.nav-item').forEach((button) => {
    button.addEventListener('click', () =>
      selectPanelWithCounts(button.dataset.panel ?? 'channels'),
    );
  });

  document.querySelectorAll<HTMLButtonElement>('.theme-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const theme = button.dataset.theme;
      if (!isTheme(theme) || getDraft().settings.theme === theme) return;
      getDraft().settings.theme = theme;
      applyTheme(theme);
      syncThemeButtons();
      setDirty(true);
    });
  });

  byId<HTMLInputElement>('enabled').addEventListener('change', (event) => {
    getDraft().settings.enabled = (event.target as HTMLInputElement).checked;
    setDirty(true);
    updateCounts();
  });

  byId<HTMLInputElement>('audit-comments').addEventListener('change', (event) => {
    getDraft().settings.auditComments = (event.target as HTMLInputElement).checked;
    setDirty(true);
  });

  byId('onboarding-dismiss').addEventListener('click', dismissOnboarding);

  byId('channel-add-btn').addEventListener('click', () => void addChannel());
  byId<HTMLInputElement>('channel-add').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') void addChannel();
  });
  byId('video-add-btn').addEventListener('click', () => void addVideo());
  byId<HTMLInputElement>('video-add').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') void addVideo();
  });

  byId<HTMLInputElement>('channel-search').addEventListener('input', (event) => {
    setChannelFilter((event.target as HTMLInputElement).value);
  });
  byId<HTMLInputElement>('video-search').addEventListener('input', (event) => {
    setVideoFilter((event.target as HTMLInputElement).value);
  });

  wireChannelSort(renderChannels);
  wireVideoSort(renderVideos);

  byId('save').addEventListener('click', () => {
    void (async () => {
      if (isSaving() || !isDirty()) return;
      const normalized = normalizeState(getDraft());
      const saveButton = byId<HTMLButtonElement>('save');
      saveButton.disabled = true;
      byId<HTMLButtonElement>('discard').disabled = true;
      beginSave();
      const saved = await requestMutation({ kind: 'replaceState', state: normalized });
      if (!saved) {
        failSave();
        setDirty(true);
        setStatus('save-status', t('saveFailed'), false);
        return;
      }
      setStatus('save-status', '', true);
      setDirty(!finishSave(saved));
      populate();
    })();
  });

  byId('discard').addEventListener('click', discardChanges);

  onLocalStorageChanged(handleExternalChange);
  byId('conflict-reload').addEventListener('click', reloadExternal);

  byId('test-url-btn').addEventListener('click', testUrl);
  byId('test-text-btn').addEventListener('click', testText);

  byId('export').addEventListener('click', exportSettings);
  byId('restore-backup').addEventListener('click', () => void restoreBackup());

  const importFile = byId<HTMLInputElement>('import-file');
  byId('import').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', () => {
    const file = importFile.files?.[0];
    if (file) void importSettings(file);
    importFile.value = '';
  });

  byId('reset').addEventListener('click', () => {
    void (async () => {
      if (!(await confirmAction(t('confirmReset')))) return;
      setDraft(defaultState());
      notify();
      setDirty(true);
    })();
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getDraft().settings.theme === 'system') applyTheme('system');
  });

  window.addEventListener('focus', () => {
    void syncPermissionWarning();
    // Blocks made in another tab (or the YouTube menu) arrive as storage
    // changes; re-run the lookup pass so a handle-only row gains its id.
    void backfillMissing();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void backfillMissing();
  });

  window.addEventListener('beforeunload', (event) => {
    if (!isDirty()) return;
    event.preventDefault();
    event.returnValue = '';
  });
}

async function init(): Promise<void> {
  document.documentElement.lang = browser.i18n.getUILanguage();
  localizeDocument();
  byId('app-version').textContent = `v${browser.runtime.getManifest().version}`;
  let initial: BlockerState;
  try {
    initial = (await readStateConfirmed()) ?? defaultState();
  } catch (error) {
    // Saving an empty fallback would replace the stored rules; stay read-only.
    console.error('YouTubeMyTube: failed to load saved settings', error);
    setStatus('save-status', t('loadFailed'), false);
    return;
  }
  commit(initial);
  buildAreas();
  wirePatternEditors();
  wireStatic();
  subscribe(populate);
  populate();
  setDirty(false);
  selectPanelWithCounts('channels');
  void backfillMissing().catch((error) => {
    console.error('Backfill failed', error);
  });
  void syncPermissionWarning();
}

void init();
