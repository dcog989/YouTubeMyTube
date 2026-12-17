import { t } from '../shared/i18n';
import { matchDirectNavigation, matchEntity } from '../shared/match';
import { reasonDetail } from '../shared/reason-copy';
import { parseBlockInput } from '../shared/resolve';
import { compileRules } from '../shared/rules';
import type { BlockerState, Entity, MatchResult, ParsedUrl } from '../shared/types';
import { byId } from '../shared/ui';
import {
  isMixPlaylistUrl,
  isMixWatchUrl,
  isYouTubeUrl,
  parseYouTubeUrl,
  pathnameFrom,
} from '../shared/url';
import { setStatus } from './dom';
import { getDraft } from './state';

function showResult(blocked: boolean | null, message: string): void {
  setStatus('test-result', blocked === null ? '' : message, !blocked);
}

function blockedMessage(result: MatchResult): string {
  return result.blocked ? reasonDetail(result.reason) : t('notBlocked');
}

// The Add boxes accept bare ids and handles; the tester has to accept the same
// forms instead of calling them "not blocked".
function targetFromInput(value: string): ParsedUrl {
  const parsed = parseYouTubeUrl(value);
  if (parsed.kind !== 'other') return parsed;
  const input = parseBlockInput(value);
  if (input?.kind === 'video') return { kind: 'video', videoId: input.videoId };
  if (input?.kind === 'channel') {
    return { kind: 'channel', channelId: input.channelId, handle: input.handle };
  }
  return parsed;
}

// The tester must answer what the content script would do, so the checks follow
// `decidePage`: blocking off, YouTube host, area/rules, then the mix context.
// A blocked video in a mix reports the video, not the mix.
export function evaluateUrl(value: string, state: BlockerState): MatchResult {
  if (!state.settings.enabled) return { blocked: false };
  if (!isYouTubeUrl(value)) return { blocked: false };

  const target = targetFromInput(value);
  const result = matchDirectNavigation(
    target,
    pathnameFrom(value),
    compileRules(state.rules),
    state.areas,
  );
  if (result.blocked) return result;
  if (!state.areas.mixPlaylists) return { blocked: false };
  if (isMixPlaylistUrl(value)) {
    return { blocked: true, reason: { kind: 'area', value: 'mixPlaylists' } };
  }
  // Block the mix context, not the video: the cover offers the standalone URL.
  if (isMixWatchUrl(value) && target.videoId) {
    return { blocked: true, reason: { kind: 'mix', value: target.videoId } };
  }
  return { blocked: false };
}

export function testUrl(): void {
  const value = byId<HTMLInputElement>('test-url').value.trim();
  if (!value) {
    showResult(null, '');
    return;
  }
  const result = evaluateUrl(value, getDraft());
  showResult(result.blocked, blockedMessage(result));
}

export function evaluateText(value: string, type: string, state: BlockerState): MatchResult {
  if (!state.settings.enabled) return { blocked: false };
  const entity = { [type]: value } as Entity;
  return matchEntity(entity, compileRules(state.rules));
}

export function testText(): void {
  const type = byId<HTMLSelectElement>('test-type').value;
  const value = byId<HTMLInputElement>('test-text').value;
  if (!value) {
    showResult(null, '');
    return;
  }

  const result = evaluateText(value, type, getDraft());
  showResult(result.blocked, blockedMessage(result));
}
