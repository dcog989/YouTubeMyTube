import { compileRules } from '../shared/rules';
import type { BlockerState, CompiledRules, FilterRules } from '../shared/types';

export interface Snapshot {
  state: BlockerState;
  compiled: CompiledRules;
}

let snapshot: Snapshot | null = null;

export interface Store {
  getSnapshot(): Snapshot | null;
  // Pass `compiled` to reuse rules that did not change instead of recompiling them.
  setState(next: BlockerState, compiled?: CompiledRules): void;
}

export const store: Store = {
  getSnapshot() {
    return snapshot;
  },
  setState(next, compiled) {
    snapshot = { state: next, compiled: compiled ?? compileRules(next.rules) };
  },
};

export interface ApplyDecision {
  // Whether the page must re-run filtering and the block evaluation.
  rescans: boolean;
  // Whether the card/comment filter must re-run; area-only changes need none.
  refilter: boolean;
  // Whether the previous compiled rules can be reused.
  rulesEqual: boolean;
}

// Theme and onboarding changes cannot change what is hidden or where a page redirects.
export function applyDecision(previous: BlockerState | null, next: BlockerState): ApplyDecision {
  if (!previous) return { rescans: true, refilter: true, rulesEqual: false };
  const rulesEqual = rulesKey(previous.rules) === rulesKey(next.rules);
  const enabledChanged = previous.settings.enabled !== next.settings.enabled;
  const areasChanged = JSON.stringify(previous.areas) !== JSON.stringify(next.areas);
  return {
    rulesEqual,
    refilter: !rulesEqual || enabledChanged,
    rescans: !rulesEqual || enabledChanged || areasChanged,
  };
}

// Only the fields `compileRules` reads take part in the comparison: a metadata
// backfill that fills a title or clears `lookupFailed` changes nothing visible,
// and stringifying the raw rows made every open tab rescan for it. The key is
// conservative (trimmed values and list order still count), so it can only
// rescan too often, never too rarely.
function rulesKey(rules: FilterRules): string {
  return JSON.stringify({
    videos: rules.videos.map((video) => video.id),
    channels: rules.channels.map((channel) => [channel.id, channel.handle, channel.name]),
    channelFilters: rules.channelFilters,
    titleFilters: rules.titleFilters,
    commentFilters: rules.commentFilters,
  });
}
