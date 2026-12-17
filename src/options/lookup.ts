import { type ChannelMeta, parseBlockInput } from '../shared/resolve';
import type { ChannelEntry, VideoEntry } from '../shared/types';
import { CHANNEL_ID, normalizeHandle, parseYouTubeUrl } from '../shared/url';

export interface ChannelSnapshot {
  id: string;
  name: string;
  handle: string;
}

export type ChannelAddStep = 'stale' | 'not-found' | 'apply';

// The row a lookup started for may be edited, merged or removed while the
// request runs. Re-applying its metadata would overwrite that edit, so every
// outcome for a changed row is discarded.
export function channelAddStep(
  stored: ChannelEntry | undefined,
  before: ChannelSnapshot,
  handle: string,
  meta: ChannelMeta,
): ChannelAddStep {
  if (!stored) return 'stale';
  if (stored.id !== before.id || stored.name !== before.name || stored.handle !== before.handle) {
    return 'stale';
  }
  return handle && !meta.name && !meta.id ? 'not-found' : 'apply';
}

export function pendingChannel(
  channels: ChannelEntry[],
  before: ChannelSnapshot,
): ChannelEntry | undefined {
  return channels.find(
    (channel) =>
      channel.id === before.id && channel.name === before.name && channel.handle === before.handle,
  );
}

interface ChannelIdEdit {
  id: string;
  handle: string;
}

// The row's ID cell is edited one keystroke at a time, so a partial value must
// not replace the row's identity or wipe its metadata. Only an id or a URL the
// network layer can match may become the new identity.
function channelIdEdit(value: string): ChannelIdEdit | null {
  const trimmed = value.trim();
  if (CHANNEL_ID.test(trimmed)) return { id: trimmed, handle: '' };
  const parsed = parseYouTubeUrl(trimmed);
  if (parsed.channelId) return { id: parsed.channelId, handle: '' };
  if (parsed.handle) return { id: '', handle: normalizeHandle(parsed.handle) };
  return null;
}

// Returns true when the row changed. The caller marks the draft dirty.
export function applyChannelIdEdit(channel: ChannelEntry, value: string): boolean {
  const next = channelIdEdit(value);
  if (!next) return false;
  const same = next.id ? next.id === channel.id : next.handle === normalizeHandle(channel.handle);
  if (same) return false;
  // The name and handle belong to the old identity; keeping them would keep
  // blocking the channel the user is replacing.
  channel.id = next.id;
  channel.handle = next.handle;
  channel.name = '';
  delete channel.lookupFailed;
  return true;
}

export function applyVideoIdEdit(video: VideoEntry, value: string): boolean {
  const parsed = parseBlockInput(value, 'video');
  if (parsed?.kind !== 'video' || parsed.videoId === video.id) return false;
  video.id = parsed.videoId;
  video.title = '';
  delete video.lookupFailed;
  return true;
}
