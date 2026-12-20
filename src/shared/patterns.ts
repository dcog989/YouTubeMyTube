import type { CompiledPattern } from './types';

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isActiveEntry(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.startsWith('//');
}

export function countActiveEntries(entries: string[]): number {
  return entries.filter((entry) => isActiveEntry(entry)).length;
}

const REGEX_ENTRY = /^\/(.*)\/([a-z]*)$/i;

const WORD_CHAR_CLASS = '\\p{L}\\p{N}';
const WORD_CHAR = new RegExp(`[${WORD_CHAR_CLASS}]`, 'u');

function charBefore(text: string, index: number): string | undefined {
  if (index <= 0) return undefined;
  const last = text.charCodeAt(index - 1);
  if (last >= 0xdc00 && last <= 0xdfff && index >= 2) {
    const first = text.charCodeAt(index - 2);
    if (first >= 0xd800 && first <= 0xdbff) return text.slice(index - 2, index);
  }
  return text.slice(index - 1, index);
}

function charAt(text: string, index: number): string | undefined {
  if (index >= text.length) return undefined;
  const code = text.codePointAt(index);
  return code === undefined ? undefined : String.fromCodePoint(code);
}

function isWordChar(char: string | undefined): boolean {
  return char !== undefined && WORD_CHAR.test(char);
}

// Keywords match whole words case-insensitively (`ai` matches `AI clip`, not
// `plain`). The caller passes lower-cased text and keyword.
export function matchesKeyword(lowerText: string, lowerKeyword: string): boolean {
  let index = lowerText.indexOf(lowerKeyword);
  while (index !== -1) {
    const end = index + lowerKeyword.length;
    if (!isWordChar(charBefore(lowerText, index)) && !isWordChar(charAt(lowerText, end))) {
      return true;
    }
    index = lowerText.indexOf(lowerKeyword, index + 1);
  }
  return false;
}

export function isRegexEntry(value: string): boolean {
  return REGEX_ENTRY.test(value.trim());
}

// Keyword entries match case-insensitively, regex entries do not: `Drama` and
// `drama` are one filter, `/Drama/` and `/drama/` are two.
export function patternKey(value: string): string {
  const trimmed = value.trim();
  return isRegexEntry(trimmed) ? trimmed : trimmed.toLowerCase();
}

function compareEntries(a: string, b: string): number {
  const lowerA = a.toLowerCase();
  const lowerB = b.toLowerCase();
  if (lowerA < lowerB) return -1;
  if (lowerA > lowerB) return 1;
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function sortEntries(entries: string[]): string[] {
  // Keep `//` comment runs (and blank separators) attached to the entry they
  // describe so sorting does not strip comments away to the top of the list.
  const blocks: Array<{ entry: string; lines: string[] }> = [];
  let pending: string[] = [];
  for (const line of entries) {
    if (isActiveEntry(line)) {
      blocks.push({ entry: line, lines: [...pending, line] });
      pending = [];
    } else {
      pending.push(line);
    }
  }
  blocks.sort((a, b) => compareEntries(a.entry, b.entry));
  return [...blocks.flatMap((block) => block.lines), ...pending];
}

function isUnboundedBrace(source: string, index: number): boolean {
  const end = source.indexOf('}', index);
  if (end === -1) return false;
  return /^\{\d*,\s*\}$/.test(source.slice(index, end + 1));
}

// A fixed repetition consumes the same text every time, so repeating it cannot
// introduce the ambiguous splits that make a nested quantifier dangerous.
function isExactBrace(source: string, index: number): boolean {
  const end = source.indexOf('}', index);
  if (end === -1) return false;
  return /^\{\d+\}$/.test(source.slice(index, end + 1));
}

interface GroupState {
  quantified: boolean;
  modifier: 'none' | 'question' | 'angle' | 'name';
  // First literal char of each `|` branch, or undefined before the branch has
  // a token and null when the branch starts with a non-literal token.
  starts: Array<string | null | undefined>;
}

function markStart(group: GroupState, char: string | null): void {
  const index = group.starts.length - 1;
  if (group.starts[index] === undefined) group.starts[index] = char;
}

function advanceModifier(group: GroupState, char: string): void {
  if (group.modifier === 'question') {
    if (char === '<') group.modifier = 'angle';
    else if (char === ':' || char === '=' || char === '!') group.modifier = 'none';
    else group.modifier = 'none';
    return;
  }
  if (group.modifier === 'angle') {
    group.modifier = char === '=' || char === '!' ? 'none' : 'name';
    return;
  }
  if (char === '>') group.modifier = 'none';
}

function hasOverlappingAlternatives(starts: Array<string | null | undefined>): boolean {
  const seen = new Set<string>();
  for (const start of starts) {
    if (typeof start !== 'string') continue;
    if (seen.has(start)) return true;
    seen.add(start);
  }
  return false;
}

// Reject a quantified group that repeats a quantifier, e.g. `(a+)+`, or an
// unbounded group whose alternatives share a first literal, e.g. `(a|aa)+`. A
// user or imported regex like that backtracks for seconds and freezes the
// page, and JavaScript gives no way to time out a running match. This is a
// heuristic: it catches the common catastrophic forms, not every slow regex.
function hasNestedQuantifier(source: string): boolean {
  const groups: GroupState[] = [{ quantified: false, modifier: 'none', starts: [undefined] }];
  let escaped = false;
  let inClass = false;
  let groupStart = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i] ?? '';
    const current = groups[groups.length - 1];
    if (!current) break;
    if (escaped) {
      escaped = false;
      continue;
    }
    if (current.modifier !== 'none') {
      if (char === '\\') {
        escaped = true;
        continue;
      }
      advanceModifier(current, char);
      continue;
    }
    if (char === '\\') {
      escaped = true;
      groupStart = false;
      markStart(current, null);
      continue;
    }
    if (inClass) {
      if (char === ']') inClass = false;
      continue;
    }
    if (char === '[') {
      inClass = true;
      groupStart = false;
      markStart(current, null);
      continue;
    }
    if (char === '(') {
      markStart(current, null);
      groups.push({ quantified: false, modifier: 'none', starts: [undefined] });
      groupStart = true;
      continue;
    }
    if (char === ')') {
      const group = groups.pop() ?? { quantified: false, modifier: 'none', starts: [] };
      const next = source[i + 1];
      const outer =
        next === '*' || next === '+' || (next === '{' && isUnboundedBrace(source, i + 1));
      if (outer && (group.quantified || hasOverlappingAlternatives(group.starts))) return true;
      if (outer || group.quantified) {
        const parent = groups[groups.length - 1];
        if (parent) parent.quantified = true;
      }
      groupStart = false;
      continue;
    }
    if (char === '|') {
      current.starts.push(undefined);
      groupStart = false;
      continue;
    }
    if (char === '*' || char === '+' || char === '?' || char === '{') {
      // `?` right after `(` marks a group modifier (`?:`, `?=`, `?<name>`), not
      // a quantifier.
      if (groupStart && char === '?') {
        current.modifier = 'question';
        groupStart = false;
        continue;
      }
      // An exact `{n}` repeats a fixed amount, so it is not a nested quantifier
      // when the group itself is repeated.
      if (char === '{' && isExactBrace(source, i)) {
        groupStart = false;
        continue;
      }
      current.quantified = true;
      groupStart = false;
      continue;
    }
    if (char === '^' || char === '$') {
      groupStart = false;
      continue;
    }
    if (char === '.') markStart(current, null);
    else markStart(current, char.toLowerCase());
    groupStart = false;
  }

  return false;
}

export function parsePattern(raw: string): RegExp | null {
  const trimmed = raw.trim();
  if (!isActiveEntry(trimmed)) return null;

  const regexForm = REGEX_ENTRY.exec(trimmed);
  if (regexForm) {
    const source = regexForm[1] ?? '';
    // `g`/`y` are stateful with reused `test()` calls; drop them.
    const flags = (regexForm[2] ?? '').replace(/[gy]/gi, '');
    if (hasNestedQuantifier(source)) return null;
    try {
      return new RegExp(source, flags);
    } catch {
      return null;
    }
  }

  return new RegExp(
    `(?<![${WORD_CHAR_CLASS}])${escapeRegExp(trimmed)}(?![${WORD_CHAR_CLASS}])`,
    'iu',
  );
}

export function invalidPatterns(entries: string[]): string[] {
  return entries.filter((entry) => isActiveEntry(entry) && parsePattern(entry) === null);
}

export function compilePatterns(entries: string[]): CompiledPattern[] {
  const compiled: CompiledPattern[] = [];
  for (const raw of entries) {
    const trimmed = raw.trim();
    if (!isActiveEntry(trimmed)) continue;
    // Keyword entries stay literal whole-word checks, so they can scan the full
    // text; only user regexes are bounded at match time.
    if (!isRegexEntry(trimmed)) {
      compiled.push({ raw: trimmed, matcher: trimmed.toLowerCase() });
      continue;
    }
    const regex = parsePattern(trimmed);
    if (regex) compiled.push({ raw: trimmed, matcher: regex });
  }
  return compiled;
}
