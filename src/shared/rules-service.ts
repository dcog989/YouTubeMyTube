import type { MetadataFix } from './mutations';
import type { Reason } from './reason';
import type { ChannelMeta } from './resolve';
import type { ChannelLookup } from './rules';
import { requestMutation } from './runtime';
import type { BlockerState, ChannelEntry, VideoEntry } from './types';

export function setEnabled(enabled: boolean): Promise<BlockerState | null> {
  return requestMutation({ kind: 'setEnabled', enabled });
}

export function completeOnboarding(): Promise<BlockerState | null> {
  return requestMutation({ kind: 'completeOnboarding' });
}

export function blockVideo(entry: VideoEntry): Promise<BlockerState | null> {
  return requestMutation({ kind: 'blockVideo', entry });
}

export function unblockVideo(videoId: string): Promise<BlockerState | null> {
  return requestMutation({ kind: 'unblockVideo', videoId });
}

export function blockChannel(entry: ChannelEntry): Promise<BlockerState | null> {
  return requestMutation({ kind: 'blockChannel', entry });
}

export function unblockChannel(lookup: ChannelLookup): Promise<BlockerState | null> {
  return requestMutation({ kind: 'unblockChannel', lookup });
}

// Completes a channel row with metadata resolved after the block was written.
// The fix matches the row by its original identity, so it can never overwrite a
// block or unblock made in the meantime.
export function applyChannelMeta(
  lookup: ChannelLookup,
  meta: ChannelMeta,
): Promise<BlockerState | null> {
  const fix: MetadataFix = {
    kind: 'channel',
    lookup,
    id: meta.id,
    name: meta.name,
    handle: meta.handle,
    failed: false,
  };
  return requestMutation({ kind: 'applyMetadata', fixes: [fix] });
}

export function unblockReason(reason: Reason | null): Promise<BlockerState | null> {
  if (!reason) return Promise.resolve(null);
  return requestMutation({ kind: 'unblockReason', reason });
}
