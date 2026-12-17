import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CARD_SELECTOR } from '../src/content/entity-selectors';
import { createOwnerTracker } from '../src/content/menu/owner';
import {
  MENU_EXPANDED_TRIGGER_SELECTOR,
  MENU_HOST_SELECTOR,
  MENU_TRIGGER_SELECTOR,
} from '../src/content/menu/selectors';

class FakeShadowRoot {}
class FakeElement {
  closestMap: Record<string, Element | null> = {};
  isConnected = true;
  shadowRoot: ShadowRoot | null = null;

  closest(selector: string): Element | null {
    return this.closestMap[selector] ?? null;
  }

  getRootNode(): Node {
    return {} as Node;
  }

  querySelectorAll(): Element[] {
    return [];
  }
}

class FakeMutationObserver {
  observe(): void {}
  disconnect(): void {}
}

let expanded: Element[] = [];
const fakeDocument = {
  documentElement: {} as Node,
  querySelectorAll: (selector: string) => (selector === '[aria-expanded="true"]' ? expanded : []),
};

function element(): Element {
  return new FakeElement() as unknown as Element;
}

function setClosest(target: Element, map: Record<string, Element | null>): void {
  (target as unknown as FakeElement).closestMap = map;
}

function eventFor(target: Element): MouseEvent {
  return { composedPath: () => [target] } as unknown as MouseEvent;
}

function pressTrigger(card: Element): Element {
  const trigger = element();
  setClosest(trigger, {
    [CARD_SELECTOR]: card,
    [MENU_TRIGGER_SELECTOR]: trigger,
  });
  return trigger;
}

describe('createOwnerTracker', () => {
  beforeAll(() => {
    vi.stubGlobal('Element', FakeElement);
    vi.stubGlobal('ShadowRoot', FakeShadowRoot);
    vi.stubGlobal('MutationObserver', FakeMutationObserver);
    vi.stubGlobal('document', fakeDocument);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    expanded = [];
  });

  it('ignores an expanded non-menu control when resolving a pressed card', () => {
    const card = element();
    const host = element();
    const description = element();
    setClosest(description, {
      [MENU_TRIGGER_SELECTOR]: description,
      [MENU_HOST_SELECTOR]: host,
    });
    expanded = [description];

    const tracker = createOwnerTracker();
    tracker.track(eventFor(pressTrigger(card)), () => {});

    expect(tracker.resolve(element())).toBe(card);
  });

  it('prefers an expanded menu trigger over the last pressed card', () => {
    const card = element();
    const host = element();
    const trigger = element();
    setClosest(trigger, {
      [MENU_EXPANDED_TRIGGER_SELECTOR]: trigger,
      [MENU_HOST_SELECTOR]: host,
    });
    expanded = [trigger];

    const tracker = createOwnerTracker();
    tracker.track(eventFor(pressTrigger(card)), () => {});

    expect(tracker.resolve(element())).toBe(host);
  });

  it('returns no owner for an expanded menu with no card or page owner', () => {
    const card = element();
    const trigger = element();
    setClosest(trigger, {
      [MENU_EXPANDED_TRIGGER_SELECTOR]: trigger,
      [MENU_TRIGGER_SELECTOR]: trigger,
    });
    expanded = [trigger];

    const tracker = createOwnerTracker();
    tracker.track(eventFor(pressTrigger(card)), () => {});

    expect(tracker.resolve(element())).toBeNull();
  });

  it('closes the scan gate after a press outside any card', () => {
    const card = element();
    const tracker = createOwnerTracker();
    tracker.track(eventFor(pressTrigger(card)), () => {});
    expect(tracker.isPossible()).toBe(true);

    tracker.track(eventFor(element()), () => {});
    expect(tracker.isPossible()).toBe(false);
  });
});
