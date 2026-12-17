import { t } from '../shared/i18n';
import { type ChannelMeta, parseBlockInput, resolveChannelMeta } from '../shared/resolve';
import { addChannel as addChannelRule, applyResolvedMeta, findChannel } from '../shared/rules';
import type { ChannelEntry } from '../shared/types';
import { byId } from '../shared/ui';
import { setStatus } from './dom';
import { createEntityPanel, removeLabelFor } from './entity-table';
import { applyChannelIdEdit, channelAddStep, pendingChannel } from './lookup';
import { createTableSorter, type SortColumns } from './sort';
import { draftMatchesSaved, getDraft, setDirty } from './state';

function channelValue(channel: ChannelEntry, key: string): string {
  if (key === 'name') return channel.name;
  if (key === 'handle') return channel.handle;
  return channel.id;
}

const CHANNEL_COLUMNS: SortColumns = [
  ['id', 0],
  ['name', 1],
  ['handle', 2],
];

const sorter = createTableSorter<ChannelEntry>('id', CHANNEL_COLUMNS, channelValue);

const panel = createEntityPanel<ChannelEntry>({
  bodyId: 'channel-rows',
  addId: 'channel-add',
  idLabel: t('thChannelId'),
  fields: (channel) => [channel.id, channel.name, channel.handle],
  items: () => getDraft().rules.channels,
  idOf: (channel) => channel.id,
  editId: applyChannelIdEdit,
  columns: [
    (channel) => channel.name || (channel.lookupFailed ? t('notFound') : '—'),
    (channel) => (channel.handle ? `@${channel.handle}` : '—'),
  ],
  removeLabel: (channel) => removeLabelFor(channel.id || channel.name || channel.handle),
  remove: (channel) => {
    const channels = getDraft().rules.channels;
    const draftIndex = channels.indexOf(channel);
    if (draftIndex !== -1) channels.splice(draftIndex, 1);
  },
  sort: sorter.sort,
});

export function wireChannelSort(onSort: () => void): void {
  sorter.wire('channel-rows', onSort);
}

export function setChannelFilter(value: string): void {
  panel.setFilter(value);
}

export function renderChannels(force = false): void {
  panel.render(force);
}

let legacyAddInFlight = false;

// Legacy /c/ and /user/ URLs carry no id or handle, so the page has to say
// which channel they belong to before an entry can be added.
async function addLegacyChannel(path: string, raw: string): Promise<void> {
  if (legacyAddInFlight) return;
  legacyAddInFlight = true;
  try {
    setStatus('channel-status', t('channelsLooking'), true);

    let meta: ChannelMeta | null;
    try {
      meta = await resolveChannelMeta({ path });
    } catch {
      setStatus('channel-status', t('channelsLookupFailed'), false);
      return;
    }
    if (!meta || (!meta.id && !meta.name && !meta.handle)) {
      setStatus('channel-status', t('channelsNotFound', raw), false);
      return;
    }

    const added = addChannelRule(getDraft().rules, {
      id: meta.id,
      name: meta.name,
      handle: meta.handle,
    });
    if (!added) {
      setStatus('channel-status', t('channelsAlready'), false);
      return;
    }

    // The lookup can take seconds; a value typed meanwhile must survive it.
    const input = byId<HTMLInputElement>('channel-add');
    if (input.value.trim() === raw) input.value = '';
    renderChannels();
    setDirty(true);
    setStatus('channel-status', meta.name ? t('addedNamed', meta.name) : t('channelsAdded'), true);
  } finally {
    legacyAddInFlight = false;
  }
}

export async function addChannel(): Promise<void> {
  const draft = getDraft();
  const input = byId<HTMLInputElement>('channel-add');
  const raw = input.value.trim();
  const parsed = parseBlockInput(raw, 'channel');
  if (parsed?.kind !== 'channel') {
    setStatus('channel-status', t('channelsPasteInvalid'), false);
    return;
  }

  if (parsed.path) {
    await addLegacyChannel(parsed.path, raw);
    return;
  }

  const id = parsed.channelId ?? '';
  const handle = parsed.handle ?? '';
  const name = parsed.name ?? '';
  const entry: ChannelEntry = { id, name, handle };
  const previous = findChannel(draft.rules, entry);
  const previousSnapshot: ChannelEntry | null = previous ? { ...previous } : null;
  if (!addChannelRule(draft.rules, entry)) {
    setStatus('channel-status', t('channelsAlready'), false);
    return;
  }
  const previousKept = previous ? draft.rules.channels.includes(previous) : false;

  input.value = '';
  setDirty(true);

  const stored = findChannel(draft.rules, entry);
  if (!stored) {
    renderChannels();
    setStatus('channel-status', t('channelsAdded'), true);
    return;
  }

  setStatus('channel-status', t('channelsLooking'), true);

  const before = { id: stored.id, name: stored.name, handle: stored.handle };

  try {
    const bareHandle =
      Boolean(handle) && !raw.startsWith('@') && !raw.includes('/') && !raw.includes(':');
    const meta = await resolveChannelMeta({ id, handle, name });
    const channels = getDraft().rules.channels;
    const current = pendingChannel(channels, before);
    const step = channelAddStep(current, before, handle, meta);
    if (step === 'stale' || !current) {
      setStatus('channel-status', '', true);
      return;
    }
    if (step === 'not-found') {
      if (previousSnapshot && previousKept) {
        current.id = previousSnapshot.id;
        current.name = previousSnapshot.name;
        current.handle = previousSnapshot.handle;
        if (previousSnapshot.lookupFailed) current.lookupFailed = true;
        else delete current.lookupFailed;
      } else if (!previousSnapshot) {
        const index = channels.indexOf(current);
        if (index !== -1) channels.splice(index, 1);
      }
      renderChannels();
      setDirty(!draftMatchesSaved());
      setStatus('channel-status', t('channelsNotFound', bareHandle ? raw : `@${handle}`), false);
      return;
    }
    const outcome = applyResolvedMeta(getDraft().rules, current, meta);
    if (outcome === 'merged' && !current.name && (current.id || current.handle)) {
      current.lookupFailed = true;
    }
    renderChannels();
    setDirty(true);
    if (outcome === 'conflict') {
      setStatus('channel-status', t('channelsAlready'), false);
      return;
    }
    setStatus(
      'channel-status',
      current.name ? t('addedNamed', current.name) : t('channelsAdded'),
      true,
    );
  } catch {
    renderChannels();
    setStatus('channel-status', t('channelsFetchFailed'), false);
  }
}
