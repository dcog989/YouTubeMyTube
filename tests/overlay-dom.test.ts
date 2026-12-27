import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBlankCover, VIDEO_BLANK_CLASS } from '../src/content/blank-cover';
import { createChannelOverlay } from '../src/content/channel-overlay';
import { buildActions } from '../src/content/overlay-actions';
import { OPEN_OPTIONS_REQUEST } from '../src/shared/constants';
import { defaultState } from '../src/shared/defaults';
import type { Reason } from '../src/shared/reason';

type Listener = (event: unknown) => void;

class FakeStyle {
  [key: string]: unknown;

  setProperty(name: string, value: string): void {
    this[name] = value;
  }
}

class FakeElement {
  readonly tagName: string;
  readonly children: FakeElement[] = [];
  parent: FakeElement | null = null;
  readonly style = new FakeStyle();
  readonly dataset: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly listeners = new Map<string, Listener[]>();
  readonly classList: {
    add(name: string): void;
    remove(name: string): void;
    toggle(name: string, force?: boolean): boolean;
    contains(name: string): boolean;
  };
  textContent = '';
  isConnected = false;
  focused = false;
  rect = { left: 0, top: 0, width: 0, height: 0 };
  private classes = new Set<string>();

  constructor(tagName: string) {
    this.tagName = tagName;
    this.classList = {
      add: (name) => {
        this.classes.add(name);
      },
      remove: (name) => {
        this.classes.delete(name);
      },
      toggle: (name, force) => {
        const next = force ?? !this.classes.has(name);
        if (next) this.classes.add(name);
        else this.classes.delete(name);
        return next;
      },
      contains: (name) => this.classes.has(name),
    };
  }

  get className(): string {
    return [...this.classes].join(' ');
  }

  set className(value: string) {
    this.classes = new Set(value.split(/\s+/).filter(Boolean));
  }

  setConnected(value: boolean): void {
    this.isConnected = value;
    for (const child of this.children) child.setConnected(value);
  }

  append(...nodes: FakeElement[]): void {
    for (const node of nodes) {
      node.remove();
      node.parent = this;
      this.children.push(node);
      node.setConnected(this.isConnected);
    }
  }

  prepend(...nodes: FakeElement[]): void {
    for (const node of nodes.reverse()) {
      node.remove();
      node.parent = this;
      this.children.unshift(node);
      node.setConnected(this.isConnected);
    }
  }

  appendChild(node: FakeElement): FakeElement {
    this.append(node);
    return node;
  }

  replaceChildren(...nodes: FakeElement[]): void {
    for (const child of this.children) {
      child.parent = null;
      child.setConnected(false);
    }
    this.children.length = 0;
    this.append(...nodes);
  }

  remove(): void {
    if (this.parent) {
      const index = this.parent.children.indexOf(this);
      if (index !== -1) this.parent.children.splice(index, 1);
      this.parent = null;
    }
    this.setConnected(false);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attributes.has(name);
  }

  addEventListener(type: string, listener: Listener): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: Listener): void {
    const listeners = this.listeners.get(type) ?? [];
    this.listeners.set(
      type,
      listeners.filter((entry) => entry !== listener),
    );
  }

  dispatchClick(): void {
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    for (const listener of this.listeners.get('click') ?? []) listener(event);
  }

  focus(): void {
    this.focused = true;
  }

  getBoundingClientRect() {
    return this.rect;
  }

  querySelector(selector: string): FakeElement | null {
    if (!selector.startsWith('.')) return null;
    const name = selector.slice(1);
    return descendants(this).find((element) => hasClass(element, name)) ?? null;
  }

  querySelectorAll(): FakeElement[] {
    return [];
  }
}

function descendants(root: FakeElement): FakeElement[] {
  const result: FakeElement[] = [];
  const visit = (node: FakeElement): void => {
    for (const child of node.children) {
      result.push(child);
      visit(child);
    }
  };
  visit(root);
  return result;
}

function hasClass(element: FakeElement, name: string): boolean {
  return element.className.split(/\s+/).includes(name);
}

function byClass(root: FakeElement, name: string): FakeElement | undefined {
  return descendants(root).find((element) => hasClass(element, name));
}

class FakeDocument {
  readonly documentElement = new FakeElement('html');
  readonly body = new FakeElement('body');
  readonly queryResults = new Map<string, FakeElement | null>();

  constructor() {
    this.documentElement.append(this.body);
    this.documentElement.setConnected(true);
  }

  createElement(tagName: string): FakeElement {
    return new FakeElement(tagName);
  }

  querySelector(selector: string): FakeElement | null {
    return this.queryResults.get(selector) ?? null;
  }

  querySelectorAll(): FakeElement[] {
    return [];
  }
}

class FakeMutationObserver {
  static instances: FakeMutationObserver[] = [];
  disconnected = false;
  private readonly callback: () => void;

  constructor(callback: () => void) {
    this.callback = callback;
    FakeMutationObserver.instances.push(this);
  }

  observe(): void {}

  disconnect(): void {
    this.disconnected = true;
  }

  trigger(): void {
    this.callback();
  }
}

class FakeResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

function setupDom(): {
  doc: FakeDocument;
  sendMessage: ReturnType<typeof vi.fn>;
  win: { location: { href: string } };
} {
  FakeMutationObserver.instances = [];
  const doc = new FakeDocument();
  const sendMessage = vi.fn();
  const browserGlobal = (globalThis as { browser: { runtime?: unknown } }).browser;
  browserGlobal.runtime = {
    getURL: (path: string) => `moz-extension://test/${path}`,
    sendMessage,
  };
  const win = {
    location: { href: 'https://www.youtube.com/watch?v=abcdefghijk' },
    scrollX: 0,
    scrollY: 0,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', win);
  vi.stubGlobal('Element', FakeElement);
  vi.stubGlobal('MutationObserver', FakeMutationObserver);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 1),
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  return { doc, sendMessage, win };
}

function guardMock() {
  const release = vi.fn();
  const acquire = vi.fn(() => ({ release }));
  return { guard: { acquire }, acquire, release };
}

const VIDEO_REASON: Reason = { kind: 'video', value: 'abcdefghijk' };
const CHANNEL_REASON: Reason = { kind: 'channel', value: 'UCuAXFkgsw1L7xaCfnd5JJOw' };

async function flush(): Promise<void> {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
  const browserGlobal = (globalThis as { browser?: { runtime?: unknown } }).browser;
  if (browserGlobal) delete browserGlobal.runtime;
});

describe('blank cover', () => {
  it('places, reuses and clears the cover with one playback lease', () => {
    const { doc } = setupDom();
    const player = doc.createElement('div');
    player.isConnected = true;
    player.rect = { left: 10, top: 20, width: 640, height: 360 };
    doc.queryResults.set('#movie_player', player);
    const { guard, acquire, release } = guardMock();
    const feedback = { clear: vi.fn(), apply: vi.fn() };
    const cover = createBlankCover({ guard, feedback });

    cover.set(true, VIDEO_REASON);

    expect(doc.documentElement.classList.contains(VIDEO_BLANK_CLASS)).toBe(true);
    expect(acquire).toHaveBeenCalledTimes(1);
    expect(doc.body.children).toHaveLength(1);
    const element = doc.body.children[0];
    expect(element?.className).toContain('ytb-blank-cover');
    expect(element?.style.left).toBe('10px');
    expect(element?.style.top).toBe('20px');
    expect(element?.style.width).toBe('640px');
    expect(element?.style.height).toBe('360px');
    expect(element?.style['--ytb-thumbnail']).toBe(
      'url("https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg")',
    );
    expect(element && byClass(element, 'ytb-block-remove')).toBeDefined();

    cover.set(true);
    expect(doc.body.children).toHaveLength(1);
    expect(element?.children).toHaveLength(0);
    expect(acquire).toHaveBeenCalledTimes(1);

    cover.set(true, { kind: 'channelName', value: 'Blocked' });
    expect(element && byClass(element, 'ytb-block-settings')).toBeDefined();

    const nextPlayer = doc.createElement('div');
    nextPlayer.isConnected = true;
    nextPlayer.rect = { left: 50, top: 60, width: 800, height: 450 };
    doc.queryResults.set('#movie_player', nextPlayer);
    cover.set(true, VIDEO_REASON);
    expect(element?.style.left).toBe('50px');
    expect(element?.style.width).toBe('800px');

    cover.clear();
    expect(doc.documentElement.classList.contains(VIDEO_BLANK_CLASS)).toBe(false);
    expect(doc.body.children).toHaveLength(0);
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('starts tracking a player box inserted after the cover mounts', () => {
    const { doc } = setupDom();
    const { guard } = guardMock();
    const feedback = { clear: vi.fn(), apply: vi.fn() };
    const cover = createBlankCover({ guard, feedback });

    cover.set(true, VIDEO_REASON);
    const element = doc.body.children[0];
    expect(element?.style.left).toBeUndefined();
    const observer = FakeMutationObserver.instances.at(-1);
    expect(observer).toBeDefined();
    expect(observer?.disconnected).toBe(false);

    const player = doc.createElement('div');
    player.isConnected = true;
    player.rect = { left: 5, top: 6, width: 320, height: 180 };
    doc.queryResults.set('#movie_player', player);
    observer?.trigger();

    expect(observer?.disconnected).toBe(true);
    expect(element?.style.left).toBe('5px');
    expect(element?.style.width).toBe('320px');
  });

  it('dismisses the cover for the current video when watching anyway', () => {
    const { doc, win } = setupDom();
    const player = doc.createElement('div');
    player.isConnected = true;
    player.rect = { left: 0, top: 0, width: 640, height: 360 };
    doc.queryResults.set('#movie_player', player);
    const { guard, acquire, release } = guardMock();
    const feedback = { clear: vi.fn(), apply: vi.fn() };
    const cover = createBlankCover({ guard, feedback });

    cover.set(true, VIDEO_REASON);
    const element = doc.body.children[0];
    const watch = element && byClass(element, 'ytb-block-anyway');
    expect(watch).toBeDefined();

    watch?.dispatchClick();
    expect(doc.documentElement.classList.contains(VIDEO_BLANK_CLASS)).toBe(false);
    expect(doc.body.children).toHaveLength(0);
    expect(release).toHaveBeenCalledTimes(1);
    expect(feedback.clear).not.toHaveBeenCalled();

    // Re-evaluating the same video must not bring the cover back.
    cover.set(true, VIDEO_REASON);
    expect(doc.body.children).toHaveLength(0);
    expect(acquire).toHaveBeenCalledTimes(1);

    // Leaving for another blocked video restores the cover.
    win.location.href = 'https://www.youtube.com/watch?v=lmnopqrstuv';
    cover.set(true, VIDEO_REASON);
    expect(doc.body.children).toHaveLength(1);
    expect(acquire).toHaveBeenCalledTimes(2);
  });
});

describe('channel overlay', () => {
  it('shows one inert overlay, refocuses safely and releases its lease', () => {
    const { doc } = setupDom();
    const app = doc.createElement('ytd-app');
    app.isConnected = true;
    doc.queryResults.set('ytd-app, ytm-app', app);
    const { guard, acquire, release } = guardMock();
    const feedback = { clear: vi.fn(), apply: vi.fn() };
    const overlay = createChannelOverlay({ guard, feedback });

    overlay.show({ reason: CHANNEL_REASON, name: 'Blocked', id: CHANNEL_REASON.value });

    expect(doc.body.children).toHaveLength(1);
    expect(app.hasAttribute('inert')).toBe(true);
    expect(acquire).toHaveBeenCalledTimes(1);
    const root = doc.body.children[0];
    expect(root?.getAttribute('role')).toBe('dialog');
    expect(root?.getAttribute('aria-modal')).toBe('true');
    expect(root && descendants(root).some((child) => child.textContent.includes('Blocked'))).toBe(
      true,
    );
    expect(root && byClass(root, 'ytb-block-remove')?.focused).toBe(true);
    expect(root && byClass(root, 'ytb-block-anyway')).toBeUndefined();

    overlay.show({ reason: CHANNEL_REASON, name: 'Blocked', id: CHANNEL_REASON.value });
    expect(doc.body.children).toHaveLength(1);
    expect(acquire).toHaveBeenCalledTimes(1);

    overlay.show({ reason: CHANNEL_REASON, name: 'Other', id: CHANNEL_REASON.value });
    expect(doc.body.children).toHaveLength(1);
    expect(acquire).toHaveBeenCalledTimes(2);
    expect(release).toHaveBeenCalledTimes(1);
    expect(app.hasAttribute('inert')).toBe(true);

    overlay.clear();
    expect(doc.body.children).toHaveLength(0);
    expect(app.hasAttribute('inert')).toBe(false);
    expect(release).toHaveBeenCalledTimes(2);
  });
});

describe('overlay actions', () => {
  it('adds watch anyway only for a caller that supplies the action', () => {
    setupDom();
    const feedback = { clear: vi.fn(), apply: vi.fn() };
    const onWatchAnyway = vi.fn();
    const withWatch = buildActions(VIDEO_REASON, feedback, {
      onWatchAnyway,
    }) as unknown as FakeElement;
    byClass(withWatch, 'ytb-block-anyway')?.dispatchClick();
    expect(onWatchAnyway).toHaveBeenCalledTimes(1);

    const withoutWatch = buildActions(VIDEO_REASON, feedback) as unknown as FakeElement;
    expect(byClass(withoutWatch, 'ytb-block-anyway')).toBeUndefined();
  });

  it('asks the worker to open settings from a filter block', async () => {
    const { sendMessage } = setupDom();
    sendMessage.mockResolvedValue(undefined);
    const feedback = { clear: vi.fn(), apply: vi.fn() };
    const actions = buildActions(
      { kind: 'title', value: 'x', filter: '/x/i' },
      feedback,
    ) as unknown as FakeElement;
    const settings = byClass(actions, 'ytb-block-settings');
    expect(settings).toBeDefined();

    settings?.dispatchClick();
    await flush();

    expect(sendMessage).toHaveBeenCalledWith({ type: OPEN_OPTIONS_REQUEST });
  });

  it('applies the saved state only after a successful unblock', async () => {
    const { sendMessage } = setupDom();
    const feedback = { clear: vi.fn(), apply: vi.fn() };
    const actions = buildActions(VIDEO_REASON, feedback) as unknown as FakeElement;
    const remove = byClass(actions, 'ytb-block-remove');
    expect(remove).toBeDefined();

    sendMessage.mockRejectedValueOnce(new Error('worker down'));
    remove?.dispatchClick();
    await flush();
    expect(feedback.apply).not.toHaveBeenCalled();

    const saved = defaultState();
    sendMessage.mockResolvedValueOnce(saved);
    remove?.dispatchClick();
    await flush();
    expect(feedback.apply).toHaveBeenCalledWith(saved);
  });
});
