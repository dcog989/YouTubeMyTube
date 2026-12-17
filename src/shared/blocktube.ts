import type { MessageKey } from './i18n';
import { escapeRegExp, isActiveEntry, isRegexEntry, patternKey } from './patterns';
import { mergeChannelEntries } from './rules';
import type { AreaFlags, AreaKey, BlockerState, ChannelEntry } from './types';
import { CHANNEL_ID, HANDLE, normalizeHandle, splitChannelLabel, VIDEO_ID } from './url';

export type ImportedChannelRef = { name: string; handle: string };

// BlockTube's stock snippet is comments plus `return false;`; any added statement
// means the user wrote custom conditions, even if the marker comment remains.
const STOCK_JAVASCRIPT = /^(?:\([^)]*\)\s*=>\s*\{)?\s*return\s+false;?\s*\}?$/;

const FILTER_LIST_KEYS = ['videoId', 'channelId', 'channelName', 'title', 'comment'] as const;

const UNSUPPORTED_OPTIONS: ReadonlyArray<readonly [string, MessageKey]> = [
  ['autoplay', 'importSkipAutoplay'],
  ['movies', 'importSkipMovies'],
  ['suggestions_only', 'importSkipSuggestionsOnly'],
  ['disable_db_normalize', 'importSkipAudioNormalization'],
  ['disable_on_history', 'importSkipHistory'],
  ['disable_you_there', 'importSkipYouThere'],
  ['block_feedback', 'importSkipBlockFeedback'],
];

// BlockTube matches a plain keyword only as a whole word, while the app matches
// keywords anywhere in the text. Converting an imported keyword to a
// whole-word expression keeps the filters behaving as they did there; regex
// entries already mean the same in both tools.
function keywordPattern(entry: string): string {
  if (isRegexEntry(entry)) return entry;
  return `/(?<![\\p{L}\\p{N}])${escapeRegExp(entry)}(?![\\p{L}\\p{N}])/iu`;
}

export interface BlockTubeImport {
  videoIds: string[];
  channelIds: string[];
  channelRefs: ImportedChannelRef[];
  channelNameFilters: string[];
  titleFilters: string[];
  commentFilters: string[];
  areas: Partial<AreaFlags>;
  skipped: MessageKey[];
}

export interface BlockTubeMergeResult {
  state: BlockerState;
  added: number;
}

interface SanitizedList {
  entries: string[];
  rejected: number;
}

// IDs are case-sensitive, so only pattern lists pass `patternKey` as their key.
function sanitizeList(
  value: unknown,
  validate?: RegExp,
  keyOf: (entry: string) => string = (entry) => entry,
): SanitizedList {
  if (!Array.isArray(value)) return { entries: [], rejected: 0 };
  const seen = new Set<string>();
  const entries: string[] = [];
  let rejected = 0;
  for (const item of value) {
    if (typeof item !== 'string') {
      rejected += 1;
      continue;
    }
    const entry = item.trim();
    if (!isActiveEntry(entry)) continue;
    if (validate && !validate.test(entry)) {
      rejected += 1;
      continue;
    }
    const key = keyOf(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push(entry);
  }
  return { entries, rejected };
}

function isHandleEntry(entry: string): boolean {
  return entry.startsWith('@') && HANDLE.test(normalizeHandle(entry));
}

// BlockTube matches channel names as text, so bare names stay pattern filters.
// A label carrying a handle keeps both halves on one channel row; a trailing
// `@word` that is not a valid handle stays part of the name.
function splitChannelEntries(entries: string[]): {
  refs: ImportedChannelRef[];
  filters: string[];
} {
  const refs: ImportedChannelRef[] = [];
  const filters: string[] = [];
  for (const entry of entries) {
    if (isHandleEntry(entry)) {
      refs.push({ name: '', handle: normalizeHandle(entry) });
      continue;
    }
    const { name, handle } = splitChannelLabel(entry);
    if (handle && HANDLE.test(handle)) refs.push({ name, handle });
    else filters.push(handle ? entry : name);
  }
  return { refs, filters };
}

function hasAdvancedJavaScript(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const code = value
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .trim();
  return code.length > 0 && !STOCK_JAVASCRIPT.test(code);
}

function hasVideoLengthFilter(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.some((entry) => typeof entry === 'number' && Number.isFinite(entry))
  );
}

export function parseBlockTubeBackup(value: unknown): BlockTubeImport | null {
  if (!value || typeof value !== 'object') return null;

  const record = value as Record<string, unknown>;
  const filters = record.filterData;
  if (!filters || typeof filters !== 'object' || Array.isArray(filters)) return null;

  const filterData = filters as Record<string, unknown>;
  if (!FILTER_LIST_KEYS.some((key) => Array.isArray(filterData[key]))) return null;

  const options = record.options;
  const optionData: Record<string, unknown> =
    options && typeof options === 'object' && !Array.isArray(options)
      ? (options as Record<string, unknown>)
      : {};

  const areas: Partial<AreaFlags> = {};
  if (optionData.trending === true) areas.trendingPage = true;
  if (optionData.shorts === true) {
    areas.shortsPage = true;
    areas.shortsShelf = true;
  }
  if (optionData.mixes === true) areas.mixPlaylists = true;

  const videoIds = sanitizeList(filterData.videoId, VIDEO_ID);
  const channelIds = sanitizeList(filterData.channelId, CHANNEL_ID);
  const channelNames = sanitizeList(filterData.channelName, undefined, patternKey);

  const skipped = new Set<MessageKey>();
  if (videoIds.rejected > 0) skipped.add('importSkipVideoIds');
  if (channelIds.rejected > 0) skipped.add('importSkipChannelIds');
  if (hasAdvancedJavaScript(filterData.javascript) || optionData.enable_javascript === true) {
    skipped.add('importSkipJavascript');
  }
  if (hasVideoLengthFilter(filterData.vidLength)) skipped.add('importSkipLength');
  for (const [key, label] of UNSUPPORTED_OPTIONS) {
    if (optionData[key] === true) skipped.add(label);
  }
  if (
    typeof optionData.percent_watched_hide === 'number' &&
    Number.isFinite(optionData.percent_watched_hide)
  ) {
    skipped.add('importSkipPercentWatched');
  }
  if (typeof record.uiPass === 'string' && record.uiPass !== '') {
    skipped.add('importSkipPassword');
  }
  if (typeof optionData.block_message === 'string' && optionData.block_message.trim().length > 0) {
    skipped.add('importSkipBlockMessage');
  }

  const { refs: channelRefs, filters: channelNameFilters } = splitChannelEntries(
    channelNames.entries,
  );

  return {
    videoIds: videoIds.entries,
    channelIds: channelIds.entries,
    channelRefs,
    channelNameFilters: channelNameFilters.map(keywordPattern),
    titleFilters: sanitizeList(filterData.title, undefined, patternKey).entries.map(keywordPattern),
    commentFilters: sanitizeList(filterData.comment, undefined, patternKey).entries.map(
      keywordPattern,
    ),
    areas,
    skipped: [...skipped],
  };
}

function mergePatternList(
  existing: string[],
  incoming: string[],
): { list: string[]; added: number } {
  const seen = new Set(existing.map(patternKey));
  const list = [...existing];
  let added = 0;
  for (const entry of incoming) {
    const key = patternKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(entry);
    added += 1;
  }
  return { list, added };
}

export function mergeBlockTubeImport(
  state: BlockerState,
  data: BlockTubeImport,
): BlockTubeMergeResult {
  const rules = structuredClone(state.rules);
  let added = 0;

  const videoIds = new Set(rules.videos.map((video) => video.id.trim()));
  for (const id of data.videoIds) {
    const value = id.trim();
    if (!isActiveEntry(value) || videoIds.has(value)) continue;
    videoIds.add(value);
    rules.videos.push({ id, title: '' });
    added += 1;
  }

  const channelEntries: ChannelEntry[] = [];
  for (const id of data.channelIds) channelEntries.push({ id, name: '', handle: '' });
  for (const ref of data.channelRefs) {
    channelEntries.push({ id: '', name: ref.name, handle: ref.handle });
  }
  const merged = mergeChannelEntries(channelEntries, rules.channels);
  rules.channels = merged.channels;
  added += merged.added;

  const channelFilters = mergePatternList(rules.channelFilters, data.channelNameFilters);
  rules.channelFilters = channelFilters.list;
  added += channelFilters.added;

  const titles = mergePatternList(rules.titleFilters, data.titleFilters);
  rules.titleFilters = titles.list;
  added += titles.added;

  const comments = mergePatternList(rules.commentFilters, data.commentFilters);
  rules.commentFilters = comments.list;
  added += comments.added;

  const areas: AreaFlags = { ...state.areas };
  for (const key of Object.keys(data.areas) as AreaKey[]) {
    if (data.areas[key]) areas[key] = true;
  }

  return { state: { ...state, rules, areas }, added };
}
