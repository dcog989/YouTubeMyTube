import { CONTEXT_REQUEST } from '../shared/constants';
import { defaultState } from '../shared/defaults';
import { localizeDocument, t } from '../shared/i18n';
import { ruleCount } from '../shared/normalize';
import { resolveChannelMeta } from '../shared/resolve';
import { type ChannelLookup, findChannel, hasVideoId } from '../shared/rules';
import {
  applyChannelMeta,
  blockChannel,
  blockVideo,
  setEnabled,
  unblockChannel,
  unblockVideo,
} from '../shared/rules-service';
import { openOptionsPage } from '../shared/runtime';
import { loadState } from '../shared/state';
import { queryActiveTab, sendTabMessage } from '../shared/tabs';
import { applyTheme } from '../shared/theme';
import type { BlockerState, ChannelEntry, Entity } from '../shared/types';
import { byId } from '../shared/ui';
import { parseYouTubeUrl } from '../shared/url';

interface ActiveContext {
  videoId: string | null;
  channelId: string | null;
  handle: string | null;
  channelName: string | null;
  title: string | null;
}

let state: BlockerState = defaultState();
let stateRevision = 0;
let busy = false;
let detectToken = 0;
let activeContext: ActiveContext = {
  videoId: null,
  channelId: null,
  handle: null,
  channelName: null,
  title: null,
};

function renderCounts(): void {
  const total = ruleCount(state);
  byId('counts').textContent = total > 0 ? t('popupTotal', String(total)) : t('popupNoFilters');
}

function renderContext(): void {
  const context = byId('context');
  const videoButton = byId<HTMLButtonElement>('block-video');
  const channelButton = byId<HTMLButtonElement>('block-channel');

  const { videoId, channelId, handle, channelName } = activeContext;
  const hasChannel = channelId !== null || handle !== null || channelName !== null;
  context.hidden = !videoId && !hasChannel;
  videoButton.disabled = busy || videoId === null;
  videoButton.textContent = t(
    videoId !== null && hasVideoId(state.rules, videoId) ? 'menuUnblockVideo' : 'popupBlockVideo',
  );
  const channel = findChannel(state.rules, { id: channelId, handle, name: channelName });
  channelButton.disabled = busy || !hasChannel;
  channelButton.textContent = t(channel ? 'menuUnblockChannel' : 'popupBlockChannel');
}

function renderContextLabel(): void {
  const { videoId, channelId, handle, channelName } = activeContext;
  const label = byId('context-label');
  if (videoId) {
    label.textContent = t('contextVideo', videoId);
  } else if (channelId) {
    label.textContent = t('contextChannel', channelId);
  } else if (handle) {
    label.textContent = t('contextChannelHandle', handle);
  } else if (channelName) {
    label.textContent = t('contextChannel', channelName);
  }
}

async function detectActiveTab(): Promise<void> {
  const token = ++detectToken;
  activeContext = {
    videoId: null,
    channelId: null,
    handle: null,
    channelName: null,
    title: null,
  };
  renderContext();

  const tab = await queryActiveTab().catch(() => undefined);
  if (token !== detectToken) return;
  const parsed = tab?.url ? parseYouTubeUrl(tab.url) : { kind: 'other' as const };
  if (parsed.videoId) activeContext.videoId = parsed.videoId;
  if (parsed.channelId) activeContext.channelId = parsed.channelId;
  if (parsed.handle) activeContext.handle = parsed.handle.toLowerCase();

  // The URL already identifies the page; show its actions before asking the
  // content script, whose tab may be busy on the main thread.
  renderContextLabel();
  renderContext();

  // A channel page answers with its name and the identity the header carries,
  // so the popup does not have to block from the URL form alone.
  if (tab?.id === undefined || parsed.kind === 'other') return;
  const context = await sendTabMessage<Entity>(tab.id, { type: CONTEXT_REQUEST });
  if (token !== detectToken) return;
  if (context?.channelId && !activeContext.channelId) {
    activeContext.channelId = context.channelId;
  }
  if (context?.handle && !activeContext.handle) {
    activeContext.handle = context.handle.toLowerCase();
  }
  if (context?.channelName) activeContext.channelName = context.channelName;
  if (context?.title) activeContext.title = context.title;

  renderContextLabel();
  renderContext();
}

async function applyMutation(mutation: Promise<BlockerState | null>): Promise<void> {
  const status = byId('status');
  const next = await mutation;
  if (!next) {
    byId<HTMLInputElement>('enabled').checked = state.settings.enabled;
    status.textContent = t('actionFailed');
    status.hidden = false;
    return;
  }
  status.textContent = '';
  status.hidden = true;
  state = next;
  stateRevision += 1;
  byId<HTMLInputElement>('enabled').checked = next.settings.enabled;
  renderCounts();
  renderContext();
}

function setBusy(value: boolean): void {
  busy = value;
  byId<HTMLInputElement>('enabled').disabled = value;
  renderContext();
}

// One write at a time: a second click while the worker is answering would send
// the same mutation again (a no-op the popup reports as a failed save), or hit
// the label that already flipped and undo the block.
async function runMutation(mutation: () => Promise<BlockerState | null>): Promise<void> {
  if (busy) return;
  setBusy(true);
  try {
    await applyMutation(mutation());
  } finally {
    setBusy(false);
  }
}

// A channel page exposes only one identity form (its id or its handle). Resolve
// the other form in the background so one row covers every URL of the channel.
// The metadata fix matches the row by its original identity, so it cannot re-add
// a rule the user removed in the meantime.
function completeChannel(entry: ChannelEntry): void {
  if (Boolean(entry.id) === Boolean(entry.handle)) return;
  const lookup: ChannelLookup = { id: entry.id, handle: entry.handle, name: entry.name };
  void (async () => {
    const meta = await resolveChannelMeta(entry).catch(() => null);
    if (!meta || (!meta.id && !meta.name && !meta.handle)) return;
    await applyChannelMeta(lookup, meta);
  })();
}

function registerHandlers(): void {
  byId<HTMLInputElement>('enabled').addEventListener('change', (event) => {
    const enabled = (event.target as HTMLInputElement).checked;
    void runMutation(() => setEnabled(enabled));
  });

  byId('block-video').addEventListener('click', () => {
    const { videoId, title } = activeContext;
    if (!videoId) return;
    void runMutation(() =>
      hasVideoId(state.rules, videoId)
        ? unblockVideo(videoId)
        : blockVideo({ id: videoId, title: title ?? '' }),
    );
  });

  byId('block-channel').addEventListener('click', () => {
    const { channelId, handle, channelName } = activeContext;
    if (!channelId && !handle && !channelName) return;
    const lookup: ChannelLookup = { id: channelId, handle, name: channelName };
    if (findChannel(state.rules, lookup)) {
      void runMutation(() => unblockChannel(lookup));
      return;
    }
    const entry: ChannelEntry = {
      id: channelId ?? '',
      name: channelName ?? '',
      handle: handle ?? '',
    };
    void runMutation(() => blockChannel(entry));
    completeChannel(entry);
  });

  byId('options').addEventListener('click', () => {
    openOptionsPage();
    window.close();
  });
}

async function init(): Promise<void> {
  document.documentElement.lang = browser.i18n.getUILanguage();
  localizeDocument();
  byId<HTMLInputElement>('enabled').checked = state.settings.enabled;
  renderCounts();
  registerHandlers();

  const context = detectActiveTab();
  const revision = stateRevision;
  const loaded = await loadState();
  applyTheme(loaded.settings.theme);
  if (stateRevision === revision) {
    state = loaded;
    byId<HTMLInputElement>('enabled').checked = loaded.settings.enabled;
    renderCounts();
    renderContext();
  }
  await context;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void detectActiveTab();
  });
}

void init();
