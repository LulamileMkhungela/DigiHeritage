import { describe, expect, it } from 'vitest';
import { buildUnitLesson, isCorrect, normalise } from '../lib/lessons';
import { PHRASES, UNITS, phrasesFor } from '../content/phrases';
import { STARTER_LANGS } from '../content/languages';
import { STORIES } from '../content/stories';

describe('content integrity', () => {
  it('every starter language has every concept used by units', () => {
    for (const l of STARTER_LANGS) {
      for (const u of UNITS) {
        expect(phrasesFor(l.code, u.conceptIds).length, `${l.code}:${u.id}`).toBe(u.conceptIds.length);
      }
    }
  });
  it('phrase ids are unique', () => {
    expect(new Set(PHRASES.map((p) => p.id)).size).toBe(PHRASES.length);
  });
  it('story answers point at real options', () => {
    for (const s of STORIES) for (const q of s.questions) expect(q.options[q.answer]).toBeDefined();
  });
});

describe('lesson builder', () => {
  it('builds recognise + match + produce exercises with the answer among options', () => {
    const ex = buildUnitLesson('xh', UNITS[0].conceptIds);
    expect(ex.filter((e) => e.kind === 'meaning')).toHaveLength(5);
    expect(ex.filter((e) => e.kind === 'match')).toHaveLength(1);
    expect(ex.filter((e) => e.kind === 'say')).toHaveLength(5);
    for (const e of ex) {
      if (e.kind === 'match') continue;
      expect(e.options).toContain(e.answer);
      expect(new Set(e.options).size).toBe(e.options.length);
      expect(e.options.length).toBeGreaterThanOrEqual(3);
    }
  });
  it('uses listen exercises when a community recording exists', () => {
    const ex = buildUnitLesson('zu', UNITS[0].conceptIds, { recorded: new Set(['zu:thanks']) });
    expect(ex.some((e) => e.kind === 'listen' && e.phrase.id === 'zu:thanks')).toBe(true);
  });
  it('compares leniently', () => {
    expect(normalise('Šala gabotse!')).toBe('sala gabotse');
    const ex = buildUnitLesson('zu', ['thanks'])[0];
    expect(isCorrect(ex, 'Thank you')).toBe(true);
  });
});
