import { BADWORDS } from './badwords';
import { matchesKeyword } from './patterns';

export interface CommentAudit {
  words: string[];
  link: boolean;
  email: boolean;
  phone: boolean;
}

const LEET = new Map<string, string>([
  ['0', 'o'],
  ['1', 'i'],
  ['3', 'e'],
  ['4', 'a'],
  ['5', 's'],
  ['6', 'g'],
  ['7', 't'],
  ['8', 'b'],
  ['@', 'a'],
  ['$', 's'],
  ['!', 'i'],
  ['+', 't'],
]);
const LETTER = /[a-z]/;
const WORDISH = /[a-z0-9]/;

function foldLeet(text: string): string {
  let result = '';
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    const replacement = LEET.get(char);
    if (!replacement) {
      result += char;
      continue;
    }
    const previous = index > 0 ? text.charAt(index - 1) : '';
    const next = text.charAt(index + 1);
    const inside = LETTER.test(previous) && LETTER.test(next);
    const prefix = !WORDISH.test(previous) && LETTER.test(next) && /[0-9@$]/.test(char);
    result += inside || prefix ? replacement : char;
  }
  return result;
}

// Fold accents, hidden characters, curly apostrophes, case and leetspeak so
// `murdér`, `mu\u200brder` and `b!tch` still hit the wordlist.
export function foldText(text: string): string {
  return foldLeet(
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '')
      .replace(/[’‘]/g, "'"),
  );
}

function plainness(word: string): number {
  let letters = 0;
  for (const char of word) {
    if (LETTER.test(char)) letters += 1;
  }
  return word.length === 0 ? 0 : letters / word.length;
}

const KEYWORDS = (() => {
  const byFolded = new Map<string, { folded: string; display: string }>();
  for (const word of BADWORDS) {
    const folded = foldText(word);
    if (folded === '') continue;
    const existing = byFolded.get(folded);
    if (!existing || plainness(word) > plainness(existing.display)) {
      byFolded.set(folded, { folded, display: word });
    }
  }
  return [...byFolded.values()];
})();

const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/i;
const EMAILS_PATTERN = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;
const LINK_PATTERN =
  /\b(?:https?:\/\/|www\.|(?:[a-z0-9-]+\.)+(?:com|net|org|io|gg|me|ly|be|co|info|xyz|ru|tk|link|site|shop|app|dev|tv|to|cc|biz|online|store|club))\b/i;
const PHONE_PATTERN = /\+?\d[\d\s().-]{7,}\d/g;
// Dates and datetimes span the same separators as phone groups; strip them so
// `2026-12-26 12:30` does not merge into a 10-digit phone match.
const DATE_TIME_PATTERN =
  /\b(?:\d{4}[-.]\d{1,2}[-.]\d{1,2}|\d{1,2}[-.]\d{1,2}[-.]\d{2,4})(?:[ T]\d{1,2}(?::\d{2}(?::\d{2})?)?)?\b/g;

function hasPhone(text: string): boolean {
  for (const match of text.replace(DATE_TIME_PATTERN, ' ').matchAll(PHONE_PATTERN)) {
    const digits = match[0].replace(/\D/g, '');
    if (digits.length >= 9 && digits.length <= 15) return true;
  }
  return false;
}

export function auditComment(text: string): CommentAudit {
  const folded = foldText(text);
  const words: string[] = [];
  for (const keyword of KEYWORDS) {
    if (matchesKeyword(folded, keyword.folded)) words.push(keyword.display);
  }
  const email = EMAIL_PATTERN.test(text);
  const withoutEmails = email ? text.replace(EMAILS_PATTERN, ' ') : text;
  return {
    words,
    link: LINK_PATTERN.test(withoutEmails),
    email,
    phone: hasPhone(text),
  };
}

export function hasAuditFlags(audit: CommentAudit): boolean {
  return audit.words.length > 0 || audit.link || audit.email || audit.phone;
}
