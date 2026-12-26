import { describe, expect, it } from 'vitest';
import { normalizeEntries, parseSource, renderModule } from '../scripts/gen-badwords.mjs';
import { BADWORDS } from '../src/shared/badwords';

describe('badwords data', () => {
  it('is non-empty, lower-cased, unique and sorted', () => {
    expect(BADWORDS.length).toBeGreaterThan(0);
    expect(new Set(BADWORDS).size).toBe(BADWORDS.length);
    expect(BADWORDS).toEqual([...BADWORDS].sort());
    expect(BADWORDS.every((word) => word.length > 0 && word === word.toLowerCase())).toBe(true);
  });

  it('covers violence, self-harm, regulated goods and spam terms', () => {
    for (const word of ['blood', 'murder', 'suicide', 'cocaine', 'dm me']) {
      expect(BADWORDS).toContain(word);
    }
  });
});

describe('gen-badwords', () => {
  it('parses newline and JSON sources', () => {
    expect(parseSource('one\r\ntwo\n', 'lines')).toEqual(['one', 'two', '']);
    expect(parseSource('["one","two"]', 'json')).toEqual(['one', 'two']);
    expect(parseSource('word,category\nblood,violence\n5h1t,profanity', 'csv')).toEqual([
      'blood',
      '5h1t',
    ]);
    expect(() => parseSource('{"one": true}', 'json')).toThrow();
  });

  it('trims, lower-cases, dedupes, sorts and drops comments and control characters', () => {
    expect(normalizeEntries([' Beta ', 'alpha', '# comment', '', 'beta', 'bad\u0000word'])).toEqual(
      ['alpha', 'beta'],
    );
  });

  it('escapes quotes and backslashes in generated literals', () => {
    const module = renderModule(["don't", 'back\\slash']);
    expect(module).toContain(`  "don't",`);
    expect(module).toContain(`  'back\\\\slash',`);
  });
});
