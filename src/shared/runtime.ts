import { MUTATE_REQUEST, OPEN_OPTIONS_REQUEST } from './constants';
import type { Mutation } from './mutations';
import type { BlockerState } from './types';

export function getRuntimeUrl(path: string): string {
  return browser.runtime.getURL(path);
}

export function openOptionsPage(): void {
  void browser.runtime.openOptionsPage();
}

// Content scripts do not expose runtime.openOptionsPage, so route the request
// through the service worker.
export function requestOpenOptionsPage(): void {
  void browser.runtime.sendMessage({ type: OPEN_OPTIONS_REQUEST }).catch(() => undefined);
}

// Routes a mutation to the service worker, the single writer of stored state.
export function requestMutation(mutation: Mutation): Promise<BlockerState | null> {
  return (
    browser.runtime
      .sendMessage({ type: MUTATE_REQUEST, mutation })
      .then((response) => (response as BlockerState | null) ?? null)
      // A failed send (worker gone, extension reloading) is the same to every
      // caller as a rejected mutation.
      .catch(() => null)
  );
}

type MessageHandler = (
  message: unknown,
  sender: browser.runtime.MessageSender,
  sendResponse: (response?: unknown) => void,
) => boolean | undefined;

export function onRuntimeMessage(handler: MessageHandler): void {
  browser.runtime.onMessage.addListener(handler);
}

export function onInstalled(
  listener: (details: { reason: browser.runtime.OnInstalledReason }) => void,
): void {
  browser.runtime.onInstalled.addListener(listener);
}
