import { describe, expect, it } from 'vitest';
import { auditComment, foldText, hasAuditFlags } from '../src/shared/comment-audit';

describe('foldText', () => {
  it('folds case, accents, hidden characters, curly apostrophes and leetspeak', () => {
    expect(foldText('MURDÉR')).toBe('murder');
    expect(foldText('mu\u200brder')).toBe('murder');
    expect(foldText('mu\u00adrder')).toBe('murder');
    expect(foldText('b!tch')).toBe('bitch');
    expect(foldText('5h1t')).toBe('shit');
    expect(foldText('you’ve won')).toBe("you've won");
  });

  it('leaves terminal punctuation alone', () => {
    expect(foldText('blood!')).toBe('blood!');
    expect(foldText('murder?')).toBe('murder?');
  });
});

describe('auditComment', () => {
  it('ignores clean comments and whole-word false positives', () => {
    const clean = auditComment('This classic passage is great.');
    expect(clean.words).toEqual([]);
    expect(hasAuditFlags(clean)).toBe(false);
    expect(auditComment('The murderous scene was bloodless.').words).toEqual([]);
  });

  it('matches words from the compiled list and reports the plain spelling', () => {
    const result = auditComment('There was blood and murder.');
    expect(result.words).toEqual(['blood', 'murder']);
    expect(hasAuditFlags(result)).toBe(true);
    expect(auditComment('b1tch').words).toContain('bitch');
  });

  it('matches folded terms and phrases', () => {
    expect(auditComment('you’ve won a prize').words).toContain("you've won");
    expect(auditComment('murdér').words).toContain('murder');
  });

  it('detects links without treating emails as two findings', () => {
    const link = auditComment('check example.com for details');
    expect(link.link).toBe(true);
    expect(link.email).toBe(false);
    const email = auditComment('mail me at foo@example.com');
    expect(email.email).toBe(true);
    expect(email.link).toBe(false);
    const mixedCase = auditComment('Mail Foo@Example.com');
    expect(mixedCase.email).toBe(true);
    expect(mixedCase.link).toBe(false);
  });

  it('detects phone numbers but not dates', () => {
    expect(auditComment('call +1 555 123 4567').phone).toBe(true);
    expect(auditComment('posted 2026-12-26').phone).toBe(false);
    expect(auditComment('posted 2026-12-26 12:30').phone).toBe(false);
  });
});
