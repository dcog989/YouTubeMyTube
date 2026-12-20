import { AREA_DEFINITIONS } from './areas';
import { matchesKeyword } from './patterns';
import type {
  AreaFlags,
  AreaKey,
  CompiledPattern,
  CompiledRules,
  Entity,
  MatchResult,
  ParsedUrl,
} from './types';
import { normalizeChannelName, normalizeHandle } from './url';

const MAX_MATCH_LENGTH = 4096;

function matchingPattern(patterns: CompiledPattern[], value: string): string | null {
  const bounded = value.slice(0, MAX_MATCH_LENGTH);
  let lower: string | null = null;
  for (const pattern of patterns) {
    if (typeof pattern.matcher === 'string') {
      lower ??= value.toLowerCase();
      if (matchesKeyword(lower, pattern.matcher)) return pattern.raw;
    } else if (pattern.matcher.test(bounded)) {
      return pattern.raw;
    }
  }
  return null;
}

function filteredBlock(
  kind: 'title' | 'channelName' | 'comment',
  value: string,
  filters: CompiledPattern[],
): MatchResult | null {
  const filter = matchingPattern(filters, value);
  return filter === null ? null : { blocked: true, reason: { kind, value, filter } };
}

export function matchEntity(entity: Entity, rules: CompiledRules): MatchResult {
  const videoId = entity.videoId?.trim() ?? '';
  if (videoId && rules.videoIds.has(videoId)) {
    return { blocked: true, reason: { kind: 'video', value: videoId } };
  }
  const channelId = entity.channelId?.trim() ?? '';
  if (channelId && rules.channelIds.has(channelId)) {
    return { blocked: true, reason: { kind: 'channel', value: channelId } };
  }
  const handle = entity.handle ? normalizeHandle(entity.handle) : '';
  if (handle && rules.handles.has(handle)) {
    return { blocked: true, reason: { kind: 'handle', value: handle } };
  }
  // A card or comment that names its channel id or handle tells us which
  // channel it is; only a name-only rule should override that identity.
  const hasStrongIdentity = channelId !== '' || handle !== '';
  if (entity.channelName) {
    const name = normalizeChannelName(entity.channelName);
    if (
      name &&
      rules.channelNames.has(name) &&
      (!hasStrongIdentity || rules.weakChannelNames.has(name))
    ) {
      return { blocked: true, reason: { kind: 'channelNameRule', value: entity.channelName } };
    }
  }
  if (entity.commentAuthor) {
    const author = normalizeChannelName(entity.commentAuthor);
    if (
      author &&
      rules.channelNames.has(author) &&
      (!hasStrongIdentity || rules.weakChannelNames.has(author))
    ) {
      return { blocked: true, reason: { kind: 'channelNameRule', value: entity.commentAuthor } };
    }
  }
  if (entity.title) {
    const blocked = filteredBlock('title', entity.title, rules.titleFilters);
    if (blocked) return blocked;
  }
  if (entity.channelName) {
    const blocked = filteredBlock('channelName', entity.channelName, rules.channelFilters);
    if (blocked) return blocked;
  }
  if (entity.handle) {
    const blocked = filteredBlock('channelName', entity.handle, rules.channelFilters);
    if (blocked) return blocked;
  }
  if (entity.commentAuthor) {
    const byChannel = filteredBlock('channelName', entity.commentAuthor, rules.channelFilters);
    if (byChannel) return byChannel;
    const byComment = filteredBlock('comment', entity.commentAuthor, rules.commentFilters);
    if (byComment) return byComment;
  }
  if (entity.commentContent) {
    const blocked = filteredBlock('comment', entity.commentContent, rules.commentFilters);
    if (blocked) return blocked;
  }
  return { blocked: false };
}

export function areaForPath(pathname: string): AreaKey | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  for (const area of AREA_DEFINITIONS) {
    if (area.mode !== 'redirect') continue;
    if (normalized === area.path || normalized.startsWith(`${area.path}/`)) return area.key;
  }
  return null;
}

export function matchAreaRedirect(pathname: string, areas: AreaFlags): MatchResult {
  const area = areaForPath(pathname);
  if (area && areas[area]) {
    return { blocked: true, reason: { kind: 'area', value: area } };
  }
  return { blocked: false };
}

export function matchDirectNavigation(
  parsed: ParsedUrl,
  pathname: string,
  rules: CompiledRules,
  areas: AreaFlags,
): MatchResult {
  // The content script and DNR apply an area redirect before any entity match,
  // so a Short under an enabled Shorts area reports the area, not the video.
  const area = matchAreaRedirect(pathname, areas);
  if (area.blocked) return area;
  return matchEntity(
    { videoId: parsed.videoId, channelId: parsed.channelId, handle: parsed.handle },
    rules,
  );
}
