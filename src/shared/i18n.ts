import type enMessages from '../../_locales/en/messages.json';

export type MessageKey = keyof typeof enMessages;

// The browser resolves the message from the user's locale and falls back to the
// default locale. Return the key on a miss so a typo is visible, not empty.
export function t(key: MessageKey, substitutions?: string | string[]): string {
  const api = typeof browser === 'undefined' ? undefined : browser.i18n;
  return api?.getMessage?.(key, substitutions) || key;
}

// The shipped right-to-left locales.
const RTL_LANGUAGES = new Set(['ar', 'fa', 'he', 'ur']);

export function localizeDocument(root: ParentNode = document): void {
  if (root === document) {
    const language =
      (typeof browser === 'undefined' ? 'en' : browser.i18n.getUILanguage()).split('-')[0] ?? '';
    document.documentElement.dir = RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr';
  }
  for (const element of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = element.dataset.i18n;
    if (key) element.textContent = t(key as MessageKey);
  }
  for (const element of root.querySelectorAll<HTMLElement>('[data-i18n-attr]')) {
    const spec = element.dataset.i18nAttr ?? '';
    for (const pair of spec.split(';')) {
      const [attribute, key] = pair.split(':');
      if (!attribute || !key) continue;
      element.setAttribute(attribute, t(key as MessageKey));
    }
  }
}
