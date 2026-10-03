import type { LangCode } from '../types';
import { CONCEPT_BY_ID, phrasesFor } from '../content/phrases';
import { PROVERBS, STORIES } from '../content/stories';
import { seededRandom, shuffle } from './ids';

/**
 * Family Game Night — pass-the-phone quiz for 2–6 players. Fully offline. The
 * deck mixes vocabulary, proverbs and story questions so elders (who know the
 * proverbs) and youth (who did the lessons) can both win.
 */

export interface GNQuestion {
  kind: 'word' | 'reverse' | 'picture' | 'proverb' | 'story';
  prompt: string;
  big?: string;
  options: string[];
  answer: number;
}

export function buildDeck(lang: LangCode, count: number, seed: string): GNQuestion[] {
  const r = seededRandom(`gn:${lang}:${seed}`);
  const phrases = phrasesFor(lang).filter((p) => !p.text.includes('…'));
  const pool: GNQuestion[] = [];
  const pick3 = <T,>(arr: T[], not: T) => shuffle(arr.filter((x) => x !== not), r).slice(0, 3);
  const opts = (correct: string, wrong: string[]) => {
    const o = shuffle([correct, ...wrong], r);
    return { options: o, answer: o.indexOf(correct) };
  };

  for (const p of phrases) {
    const others = phrases.filter((q) => q.conceptId !== p.conceptId);
    pool.push({ kind: 'word', prompt: 'What does this mean?', big: p.text, ...opts(p.english, pick3(others, p).map((q) => q.english)) });
    pool.push({ kind: 'reverse', prompt: `How do you say “${p.english}”?`, ...opts(p.text, pick3(others, p).map((q) => q.text)) });
    const c = CONCEPT_BY_ID[p.conceptId];
    if (c?.emoji) pool.push({ kind: 'picture', prompt: 'Which word matches the picture?', big: c.emoji, ...opts(p.text, pick3(others, p).map((q) => q.text)) });
  }
  for (const pv of PROVERBS) {
    const wrong = pick3(PROVERBS.filter((x) => x.meaning !== pv.meaning), pv).map((x) => x.meaning);
    pool.push({ kind: 'proverb', prompt: 'What does this proverb mean?', big: pv.text, ...opts(pv.meaning, wrong) });
  }
  for (const s of STORIES) {
    for (const q of s.questions) {
      const o = shuffle(q.options.map((text, i) => ({ text, ok: i === q.answer })), r);
      pool.push({ kind: 'story', prompt: `${s.emoji} ${s.title}: ${q.q}`, options: o.map((x) => x.text), answer: o.findIndex((x) => x.ok) });
    }
  }
  // Interleave kinds so it never feels repetitive.
  const byKind = new Map<string, GNQuestion[]>();
  for (const q of shuffle(pool, r)) byKind.set(q.kind, [...(byKind.get(q.kind) ?? []), q]);
  const out: GNQuestion[] = [];
  const kinds = shuffle(Array.from(byKind.keys()), r);
  while (out.length < count && kinds.some((k) => byKind.get(k)!.length)) {
    for (const k of kinds) {
      const q = byKind.get(k)!.shift();
      if (q && out.length < count) out.push(q);
    }
  }
  return out;
}

export const QUESTION_SECONDS = 20;

/** 100 points for a correct answer + up to 50 for speed. */
export function points(correct: boolean, secondsLeft: number): number {
  if (!correct) return 0;
  return 100 + Math.round((Math.max(0, secondsLeft) / QUESTION_SECONDS) * 50);
}
