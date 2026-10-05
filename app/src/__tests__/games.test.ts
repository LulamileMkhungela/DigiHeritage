import { describe, expect, it } from 'vitest';
import { MAX_GUESSES, dailyWord, evaluateGuess, keyStates, normalizeWord, puzzleStats, shareText, wordList } from '../lib/puzzle';
import { makePattern, scoreTaps } from '../lib/rhythm';
import { SCENARIOS, buildScenario } from '../content/conversations';
import { buildDeck, points } from '../lib/gamenight';
import { childrenOf, createsCycle, generations, removePerson } from '../lib/roots';
import { STARTER_LANGS } from '../content/languages';
import { emptyProgress } from '../lib/progress';
import { addDays } from '../lib/ids';
import type { Person } from '../types';

describe('Igama puzzle', () => {
  it('scores duplicates like Wordle', () => {
    expect(evaluateGuess('ababa', 'abbey')).toEqual(['correct', 'correct', 'absent', 'present', 'absent']);
    expect(evaluateGuess('ugogo', 'ugogo')).toEqual(Array(5).fill('correct'));
    // only one 'a' in the answer → second 'a' absent
    expect(evaluateGuess('aaxyz', 'bcdaf')).toEqual(['present', 'absent', 'absent', 'absent', 'absent']);
    const k = keyStates(['amanz', 'umama'], 'umama');
    expect(k.u).toBe('correct');
  });

  it('has enough words in every starter language and picks deterministically', () => {
    for (const l of STARTER_LANGS) {
      const list = wordList(l.code);
      expect(list.length, l.code).toBeGreaterThanOrEqual(12);
      for (const p of list) expect(normalizeWord(p.text)).toMatch(/^[a-zš]{3,10}$/);
      expect(dailyWord(l.code, '2026-10-03')).toEqual(dailyWord(l.code, '2026-10-03'));
    }
  });

  it('cycles through all words before repeating', () => {
    const list = wordList('zu');
    const seen = new Set<string>();
    for (let i = 0; i < list.length; i++) seen.add(dailyWord('zu', addDays('2026-01-01', i)).word);
    expect(seen.size).toBe(list.length);
  });

  it('share text is spoiler-free', () => {
    const { word } = dailyWord('zu', '2026-10-03');
    const txt = shareText('isiZulu', 276, ['zzzzzzzzzz'.slice(0, word.length), word], word, true);
    expect(txt).toContain(`2/${MAX_GUESSES}`);
    expect(txt.toLowerCase()).not.toContain(word);
  });

  it('computes stats and win streaks', () => {
    const p = { ...emptyProgress(), puzzles: { '2026-10-01:zu': { guesses: ['a', 'b'], done: true, won: true }, '2026-10-02:zu': { guesses: ['a'], done: true, won: true }, '2026-10-03:zu': { guesses: ['a', 'b', 'c'], done: false, won: false } } };
    const s = puzzleStats(p, 'zu', '2026-10-03');
    expect(s).toMatchObject({ played: 2, won: 2, winPct: 100, streak: 2 });
    expect(s.dist[0]).toBe(1);
    expect(s.dist[1]).toBe(1);
  });
});

describe('Drum Circle rhythm', () => {
  it('generates deterministic patterns that get harder', () => {
    const a = makePattern(1, 'seed');
    expect(a).toEqual(makePattern(1, 'seed'));
    expect(a.notes[0].beat).toBe(0);
    const hard = makePattern(10, 'seed');
    expect(hard.notes.length).toBeGreaterThan(a.notes.length);
    expect(hard.bpm).toBeGreaterThan(a.bpm);
  });

  it('scores timing accuracy', () => {
    const p = makePattern(2, 'x');
    const beatMs = 60000 / p.bpm;
    const perfect = scoreTaps(p, p.notes.map((n) => ({ ms: n.beat * beatMs, pad: n.pad })));
    expect(perfect.accuracy).toBe(100);
    expect(perfect.passed).toBe(true);
    const late = scoreTaps(p, p.notes.map((n) => ({ ms: n.beat * beatMs + 100, pad: n.pad })));
    expect(late.perNote.every((x) => x.grade === 'good')).toBe(true);
    const missing = scoreTaps(p, p.notes.slice(1).map((n) => ({ ms: n.beat * beatMs, pad: n.pad })));
    expect(missing.passed).toBe(false);
    const extras = scoreTaps(p, [...p.notes.map((n) => ({ ms: n.beat * beatMs, pad: n.pad })), { ms: 5000, pad: 0 }]);
    expect(extras.extras).toBe(1);
    expect(extras.accuracy).toBe(90);
  });
});

describe('conversations & game night', () => {
  it('every scenario works in every starter language', () => {
    for (const l of STARTER_LANGS) {
      for (const s of SCENARIOS) {
        const b = buildScenario(s, l.code, 'seed');
        expect(b.closing, `${s.id}/${l.code}`).toBeTruthy();
        for (const t of b.turns) {
          expect(t.options.filter((o) => o.correct)).toHaveLength(1);
          expect(new Set(t.options.map((o) => o.label)).size).toBe(t.options.length);
          if (t.npc) expect(t.npcPhrase, `${s.id}/${t.npc}/${l.code}`).toBeTruthy();
        }
      }
    }
  });

  it('builds a mixed game-night deck with valid answers', () => {
    const deck = buildDeck('tn', 15, 's');
    expect(deck).toHaveLength(15);
    expect(new Set(deck.map((q) => q.kind)).size).toBeGreaterThanOrEqual(4);
    for (const q of deck) {
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
    expect(points(true, 20)).toBe(150);
    expect(points(true, 0)).toBe(100);
    expect(points(false, 20)).toBe(0);
  });
});

describe('family roots', () => {
  const P = (id: string, parents: string[] = []): Person => ({ id, name: id, parents, itemIds: [] });
  it('assigns generations, lines up spouses and blocks cycles', () => {
    const people = [P('gp'), P('gm'), P('dad', ['gp', 'gm']), P('mom'), P('kid', ['dad', 'mom'])];
    const g = generations(people);
    expect(g.get('gp')).toBe(0);
    expect(g.get('dad')).toBe(1);
    expect(g.get('mom')).toBe(1);
    expect(g.get('kid')).toBe(2);
    expect(childrenOf(people, 'dad').map((p) => p.id)).toEqual(['kid']);
    expect(createsCycle(people, 'gp', 'kid')).toBe(true);
    expect(createsCycle(people, 'kid', 'gm')).toBe(false);
    expect(removePerson(people, 'dad').find((p) => p.id === 'kid')!.parents).toEqual(['mom']);
  });
});

describe('South African Indigenous Games & Activities Suite', () => {
  it('includes all 9 official national codes recognized by DSAC', async () => {
    const { GAMES } = await import('../content/games');
    const officialCodes = [
      'morabaraba',
      'diketo',
      'moruba', // Ncuva
      'kgati',
      'dibeke',
      'jukskei',
      'drie-stokkies',
      'kho-kho',
      'iintonga',
    ];

    for (const code of officialCodes) {
      const g = GAMES.find((game) => game.id === code);
      expect(g, `Missing DSAC code: ${code}`).toBeDefined();
      expect(g?.officialCode).toBe(true);
      expect(g?.equipment.length).toBeGreaterThanOrEqual(1);
      expect(g?.steps.length).toBeGreaterThanOrEqual(3);
      expect(g?.winning).toBeTruthy();
    }
  });

  it('provides interactive digital simulator tags for major codes', async () => {
    const { GAMES } = await import('../content/games');
    const interactiveIds = ['morabaraba', 'diketo', 'moruba', 'kgati', 'iintonga', 'drie-stokkies', 'three-tins'];
    for (const id of interactiveIds) {
      const g = GAMES.find((game) => game.id === id);
      expect(g?.digital, `Missing digital simulator on ${id}`).toBeDefined();
    }
  });
});
