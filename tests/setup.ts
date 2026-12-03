import enMessages from '../_locales/en/messages.json';

type MessageEntry = { message: string };

const messages: Record<string, MessageEntry> = enMessages;

function getMessage(key: string, substitutions?: string | string[]): string {
  const message = messages[key]?.message;
  if (!message) return '';
  const subs =
    substitutions === undefined
      ? []
      : Array.isArray(substitutions)
        ? substitutions
        : [substitutions];
  return message.replace(/\$(\d+)/g, (match, index) => subs[Number(index) - 1] ?? match);
}

// Tests run outside an extension, so resolve messages from the English catalog
// the browser would otherwise supply. Production never bundles this file.
(globalThis as { browser?: unknown }).browser = { i18n: { getMessage } };
