import { auditComment, type CommentAudit, hasAuditFlags } from '../shared/comment-audit';
import { t } from '../shared/i18n';
import { closestAcrossShadow } from './dom';
import type { Store } from './store';

const COMPOSER_SELECTOR = [
  'ytd-comment-simplebox-renderer',
  'ytd-commentbox',
  'yt-commentbox',
  'yt-comment-simplebox-renderer',
  'ytm-comment-simplebox-renderer',
  'ytm-comment-box-renderer',
  'ytm-commentbox-renderer',
  'ytd-comments',
  'ytm-comments',
].join(',');
const EDITABLE_SELECTOR = 'textarea, [contenteditable]:not([contenteditable="false"])';
const WARNING_CLASS = 'ytb-audit-warning';
const MAX_SHOWN_WORDS = 6;

export interface CommentAuditUi {
  refresh(): void;
}

function editableInEvent(event: Event): Element | null {
  for (const node of event.composedPath()) {
    if (!(node instanceof Element)) continue;
    if (node.matches(EDITABLE_SELECTOR)) return node;
  }
  return null;
}

const BLOCK_TAGS = new Set(['DIV', 'P', 'LI', 'BLOCKQUOTE', 'PRE']);

// Line breaks in a contenteditable are `<br>` or block elements; walk them so
// adjacent lines do not merge into one word.
function contentText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node instanceof HTMLBRElement) return '\n';
  if (!(node instanceof Element)) return '';
  const text = [...node.childNodes].map(contentText).join('');
  return BLOCK_TAGS.has(node.tagName) ? `${text}\n` : text;
}

function textOf(editable: Element): string {
  if (editable instanceof HTMLTextAreaElement || editable instanceof HTMLInputElement) {
    return editable.value;
  }
  return contentText(editable);
}

function warningText(audit: CommentAudit): string {
  const reasons: string[] = [];
  if (audit.words.length > 0) {
    const shown = audit.words.slice(0, MAX_SHOWN_WORDS).join(', ');
    const suffix = audit.words.length > MAX_SHOWN_WORDS ? '…' : '';
    reasons.push(t('auditReasonWords', `${shown}${suffix}`));
  }
  if (audit.link) reasons.push(t('auditReasonLink'));
  if (audit.email) reasons.push(t('auditReasonEmail'));
  if (audit.phone) reasons.push(t('auditReasonPhone'));
  return t('auditWarning', reasons.join('; '));
}

export function createCommentAudit(deps: { store: Store }): CommentAuditUi {
  const warnings = new Map<Element, HTMLElement>();
  let observer: MutationObserver | null = null;

  function stopWatching(): void {
    observer?.disconnect();
    observer = null;
  }

  function prune(): void {
    for (const [editable, warning] of warnings) {
      if (
        editable.isConnected &&
        warning.isConnected &&
        editable.parentElement === warning.parentElement
      ) {
        continue;
      }
      warning.remove();
      warnings.delete(editable);
    }
    if (warnings.size === 0) stopWatching();
  }

  function watch(): void {
    if (observer) return;
    observer = new MutationObserver(prune);
    observer.observe(document, { childList: true, subtree: true });
  }

  function active(): boolean {
    const snapshot = deps.store.getSnapshot();
    return Boolean(snapshot?.state.settings.enabled && snapshot.state.settings.auditComments);
  }

  function hideWarning(editable: Element): void {
    const warning = warnings.get(editable);
    if (!warning) return;
    warning.remove();
    warnings.delete(editable);
    if (warnings.size === 0) stopWatching();
  }

  function showWarning(editable: Element, message: string): void {
    let warning = warnings.get(editable);
    if (warning && (!warning.isConnected || warning.parentElement !== editable.parentElement)) {
      warning.remove();
      warnings.delete(editable);
      warning = undefined;
    }
    if (!warning) {
      if (!editable.parentElement) {
        if (warnings.size === 0) stopWatching();
        return;
      }
      warning = document.createElement('div');
      warning.className = WARNING_CLASS;
      warning.setAttribute('role', 'status');
      editable.insertAdjacentElement('afterend', warning);
      warnings.set(editable, warning);
      watch();
    }
    warning.textContent = message;
  }

  function onInput(event: Event): void {
    if (!active()) return;
    const editable = editableInEvent(event);
    if (!editable) return;
    if (!closestAcrossShadow(editable, COMPOSER_SELECTOR)) {
      hideWarning(editable);
      return;
    }
    const audit = auditComment(textOf(editable));
    if (!hasAuditFlags(audit)) {
      hideWarning(editable);
      return;
    }
    showWarning(editable, warningText(audit));
  }

  document.addEventListener('input', onInput, true);

  return {
    refresh() {
      if (active()) return;
      for (const warning of warnings.values()) warning.remove();
      warnings.clear();
      stopWatching();
    },
  };
}
