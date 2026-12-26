import { AREA_DEFINITIONS, type AreaFlags } from './areas';
import { defaultAreas, defaultRules, defaultSettings, defaultState } from './defaults';
import { countActiveEntries, patternKey, sortEntries } from './patterns';
import { mergeChannelEntries } from './rules';
import { isTheme } from './theme';
import type { BlockerState, ChannelEntry, FilterRules, Settings, VideoEntry } from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function pickBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function pickStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const entry = item.trim();
    if (entry === '') continue;
    // Keyword entries match case-insensitively; regex entries do not.
    const key = patternKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(entry);
  }
  return result;
}

function pickChannels(value: unknown): ChannelEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: ChannelEntry[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const entry: ChannelEntry = {
      id: pickString(item.id),
      name: pickString(item.name),
      handle: pickString(item.handle),
    };
    if (item.lookupFailed === true) entry.lookupFailed = true;
    entries.push(entry);
  }
  // Merge duplicate rows so they keep every field they carry.
  return mergeChannelEntries(entries).channels;
}

function pickVideos(value: unknown): VideoEntry[] {
  if (!Array.isArray(value)) return [];
  const result: VideoEntry[] = [];
  const byId = new Map<string, VideoEntry>();
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = pickString(item.id);
    const title = pickString(item.title);
    if (!id) continue;
    const existing = byId.get(id);
    if (existing) {
      if (!existing.title && title) existing.title = title;
      if (existing.title) delete existing.lookupFailed;
      else if (item.lookupFailed === true) existing.lookupFailed = true;
      continue;
    }
    const entry: VideoEntry = { id, title };
    if (item.lookupFailed === true && !title) entry.lookupFailed = true;
    byId.set(id, entry);
    result.push(entry);
  }
  return result;
}

function mergeRules(value: unknown): FilterRules {
  if (!isRecord(value)) return defaultRules();
  return {
    channels: pickChannels(value.channels),
    channelFilters: sortEntries(pickStringArray(value.channelFilters)),
    videos: pickVideos(value.videos),
    titleFilters: sortEntries(pickStringArray(value.titleFilters)),
    commentFilters: sortEntries(pickStringArray(value.commentFilters)),
  };
}

function mergeAreas(value: unknown): AreaFlags {
  const base = defaultAreas();
  if (!isRecord(value)) return base;
  const result = { ...base };
  for (const key of Object.keys(base) as (keyof AreaFlags)[]) {
    const flag = pickBoolean(value[key]);
    if (flag !== undefined) result[key] = flag;
  }
  return result;
}

function mergeSettings(value: unknown): Settings {
  const base = defaultSettings();
  if (!isRecord(value)) return base;
  const theme = value.theme;
  const enabled = pickBoolean(value.enabled);
  const auditComments = pickBoolean(value.auditComments);
  const onboardingComplete = pickBoolean(value.onboardingComplete);
  return {
    enabled: enabled ?? base.enabled,
    auditComments: auditComments ?? base.auditComments,
    theme: isTheme(theme) ? theme : base.theme,
    onboardingComplete: onboardingComplete ?? base.onboardingComplete,
  };
}

export function normalizeState(value: unknown): BlockerState {
  if (!isRecord(value)) return defaultState();
  return {
    rules: mergeRules(value.rules),
    areas: mergeAreas(value.areas),
    settings: mergeSettings(value.settings),
  };
}

export interface RuleSummary {
  videos: number;
  channels: number;
  channelFilters: number;
  titleFilters: number;
  commentFilters: number;
  areas: number;
}

export function summarizeRules(state: BlockerState): RuleSummary {
  const { channels, channelFilters, videos, titleFilters, commentFilters } = state.rules;
  let areas = 0;
  for (const area of AREA_DEFINITIONS) {
    if (state.areas[area.key]) areas += 1;
  }
  return {
    videos: videos.length,
    channels: channels.length,
    channelFilters: countActiveEntries(channelFilters),
    titleFilters: countActiveEntries(titleFilters),
    commentFilters: countActiveEntries(commentFilters),
    areas,
  };
}

export function ruleCount(state: BlockerState): number {
  const summary = summarizeRules(state);
  return (
    summary.videos +
    summary.channels +
    summary.channelFilters +
    summary.titleFilters +
    summary.commentFilters +
    summary.areas
  );
}
