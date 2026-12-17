import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEvaluator } from '../src/content/evaluate';
import type { OverlayFeedback } from '../src/content/overlay';
import type { ChannelOverlayInfo } from '../src/content/overlay-actions';
import type { Store } from '../src/content/store';
import { defaultState } from '../src/shared/defaults';
import type { Reason } from '../src/shared/reason';
import { compileRules } from '../src/shared/rules';
import type { BlockerState, Entity } from '../src/shared/types';

const BLOCKED_CHANNEL = 'UCuAXFkgsw1L7xaCfnd5JJOw';

const mocks = vi.hoisted(() => ({
  currentContext: vi.fn(),
  entityKey: vi.fn((entity: Record<string, unknown>) => JSON.stringify(entity)),
}));

vi.mock('../src/content/entity', () => ({
  currentContext: () => mocks.currentContext(),
  entityKey: (entity: Record<string, unknown>) => mocks.entityKey(entity),
  isInOwnerScope: () => false,
  isInPageTitleScope: () => false,
  isInChannelScope: () => false,
}));

function makeOverlay(): OverlayFeedback {
  return {
    clear: vi.fn<() => void>(),
    apply: vi.fn<(state: BlockerState) => void>(),
    requestBlank: vi.fn<(blanked: boolean, reason?: Reason) => void>(),
    clearChannel: vi.fn<() => void>(),
    showChannel: vi.fn<(info: ChannelOverlayInfo) => void>(),
  };
}

function makeStore(state: BlockerState): Store {
  const snapshot = { state, compiled: compileRules(state.rules) };
  return {
    getSnapshot: () => snapshot,
    setState: vi.fn(),
  };
}

function stubWindow(href: string) {
  const location = { href, pathname: new URL(href).pathname, replace: vi.fn() };
  const win: { location: typeof location; top?: unknown } = { location };
  win.top = win;
  vi.stubGlobal('window', win);
  return { location };
}

function context(entity: Entity): void {
  mocks.currentContext.mockReturnValue(entity);
}

beforeEach(() => {
  vi.useFakeTimers();
  mocks.currentContext.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('createEvaluator', () => {
  it('clears the channel overlay and blanks while the required identity is missing', () => {
    const state = defaultState();
    state.rules.channels.push({ id: BLOCKED_CHANNEL, name: 'Blocked', handle: '' });
    stubWindow('https://www.youtube.com/watch?v=abcdefghijk');
    context({ videoId: 'abcdefghijk' });
    const overlay = makeOverlay();
    const evaluator = createEvaluator({ store: makeStore(state), overlay });

    evaluator.schedule();

    expect(overlay.clearChannel).toHaveBeenCalledTimes(1);
    expect(overlay.requestBlank).toHaveBeenCalledTimes(1);
    expect(overlay.requestBlank).toHaveBeenCalledWith(true);
    expect(overlay.showChannel).not.toHaveBeenCalled();
  });

  it('does not hold a Shorts video pending while its identity is missing', () => {
    const state = defaultState();
    state.rules.channels.push({ id: BLOCKED_CHANNEL, name: 'Blocked', handle: '' });
    stubWindow('https://www.youtube.com/shorts/abcdefghijk');
    context({ videoId: 'abcdefghijk' });
    const overlay = makeOverlay();
    createEvaluator({ store: makeStore(state), overlay }).schedule();

    expect(overlay.clear).toHaveBeenCalledTimes(1);
    expect(overlay.requestBlank).not.toHaveBeenCalled();
  });

  it('blanks a blocked video and takes over a blocked channel page', () => {
    const videoState = defaultState();
    videoState.rules.videos.push({ id: 'abcdefghijk', title: '' });
    stubWindow('https://www.youtube.com/watch?v=abcdefghijk');
    context({ videoId: 'abcdefghijk' });
    const videoOverlay = makeOverlay();
    createEvaluator({ store: makeStore(videoState), overlay: videoOverlay }).schedule();
    expect(videoOverlay.requestBlank).toHaveBeenCalledWith(true, {
      kind: 'video',
      value: 'abcdefghijk',
    });

    const channelState = defaultState();
    channelState.rules.channels.push({ id: BLOCKED_CHANNEL, name: 'Blocked', handle: '' });
    stubWindow(`https://www.youtube.com/channel/${BLOCKED_CHANNEL}`);
    context({ channelId: BLOCKED_CHANNEL, channelName: 'Blocked' });
    const channelOverlay = makeOverlay();
    createEvaluator({ store: makeStore(channelState), overlay: channelOverlay }).schedule();
    expect(channelOverlay.requestBlank).toHaveBeenCalledWith(false);
    expect(channelOverlay.showChannel).toHaveBeenCalledWith({
      reason: { kind: 'channel', value: BLOCKED_CHANNEL },
      name: 'Blocked',
      id: BLOCKED_CHANNEL,
    });
  });

  it('re-evaluates mutations only for a relevant node whose identity changed', async () => {
    const state = defaultState();
    state.rules.channels.push({ id: BLOCKED_CHANNEL, name: 'Blocked', handle: '' });
    stubWindow('https://www.youtube.com/watch?v=abcdefghijk');
    context({ videoId: 'abcdefghijk', channelId: 'UCother', channelName: 'Other', title: 'Video' });
    const overlay = makeOverlay();
    const evaluator = createEvaluator({ store: makeStore(state), overlay });
    evaluator.schedule();
    expect(overlay.clear).toHaveBeenCalledTimes(1);
    expect(overlay.requestBlank).not.toHaveBeenCalled();

    context({
      videoId: 'abcdefghijk',
      channelId: BLOCKED_CHANNEL,
      channelName: 'Blocked',
      title: 'Video',
    });
    const unrelated = { matches: () => false } as unknown as Element;
    evaluator.onMutation([unrelated]);
    await Promise.resolve();
    expect(overlay.requestBlank).not.toHaveBeenCalled();

    const relevant = {
      matches: (selector: string) => selector === '[itemprop], title',
    } as unknown as Element;
    evaluator.onMutation([relevant]);
    await Promise.resolve();
    await Promise.resolve();
    expect(overlay.requestBlank).toHaveBeenCalledWith(true, {
      kind: 'channel',
      value: BLOCKED_CHANNEL,
    });
  });

  it('clears when blocking is disabled and redirects enabled areas', () => {
    const disabled = defaultState();
    disabled.settings.enabled = false;
    stubWindow('https://www.youtube.com/watch?v=abcdefghijk');
    context({ videoId: 'abcdefghijk' });
    const disabledOverlay = makeOverlay();
    createEvaluator({ store: makeStore(disabled), overlay: disabledOverlay }).schedule();
    expect(disabledOverlay.clear).toHaveBeenCalledTimes(1);
    expect(disabledOverlay.requestBlank).not.toHaveBeenCalled();

    const trending = defaultState();
    trending.areas.trendingPage = true;
    const { location } = stubWindow('https://www.youtube.com/feed/trending');
    context({});
    const areaOverlay = makeOverlay();
    createEvaluator({ store: makeStore(trending), overlay: areaOverlay }).schedule();
    expect(location.replace).toHaveBeenCalledWith('https://www.youtube.com/');
    expect(areaOverlay.requestBlank).not.toHaveBeenCalled();
  });
});
