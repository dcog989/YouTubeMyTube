export function eventTarget(event: Event): Element | null {
  return event.composedPath().find((node): node is Element => node instanceof Element) ?? null;
}

export function closestAcrossShadow(element: Element, selector: string): Element | null {
  let current: Element | null = element;
  while (current) {
    const match = current.closest(selector);
    if (match) return match;
    const root = current.getRootNode();
    current = root instanceof ShadowRoot ? root.host : null;
  }
  return null;
}

export function hasAncestorIn(node: Element, roots: ReadonlySet<Element>): boolean {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (roots.has(parent)) return true;
  }
  return false;
}

export function walkShadowRoots(
  root: ParentNode,
  visit: (element: Element, shadow: ShadowRoot | null) => boolean | undefined,
): void {
  function walkElement(element: Element): boolean {
    if (visit(element, element.shadowRoot) === false) return false;
    return element.shadowRoot ? walk(element.shadowRoot) : true;
  }

  function walk(node: ParentNode): boolean {
    if (node instanceof Element && !walkElement(node)) return false;
    for (const element of node.querySelectorAll('*')) {
      if (!walkElement(element)) return false;
    }
    return true;
  }

  walk(root);
}

export function forEachShadowRoot(
  root: ParentNode,
  visit: (shadow: ShadowRoot) => boolean | undefined,
): void {
  walkShadowRoots(root, (_element, shadow) => {
    if (!shadow) return true;
    return visit(shadow);
  });
}

// Every shadow root under `root`, collected once so a card can reuse them for
// its title and anchor lookups instead of walking the tree per field.
export function shadowRootsWithin(root: ParentNode): ShadowRoot[] {
  const roots: ShadowRoot[] = [];
  forEachShadowRoot(root, (shadow) => {
    roots.push(shadow);
    return true;
  });
  return roots;
}

export function deepQuery<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T | null {
  const direct = root.querySelector<T>(selector);
  if (direct) return direct;

  let found: T | null = null;
  forEachShadowRoot(root, (shadow) => {
    found = shadow.querySelector<T>(selector);
    return found === null;
  });
  return found;
}

export function deepQueryAll<T extends Element = Element>(root: ParentNode, selector: string): T[] {
  const results = Array.from(root.querySelectorAll<T>(selector));
  forEachShadowRoot(root, (shadow) => {
    results.push(...Array.from(shadow.querySelectorAll<T>(selector)));
    return true;
  });
  return results;
}
