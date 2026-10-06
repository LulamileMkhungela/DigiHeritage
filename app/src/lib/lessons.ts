import type { Exercise, LangCode, Phrase } from '../types';
import { phrasesFor } from '../content/phrases';
import { shuffle } from './ids';

interface BuildOptions {
  /** Phrase ids that have a community pronunciation recording. */
  recorded?: Set<string>;
  rand?: () => number;
}

function distractors<T>(pool: T[], exclude: T, n: number, rand: () => number): T[] {
  return shuffle(
    pool.filter((x) => x !== exclude),
    rand,
  ).slice(0, n);
}

function options(answer: string, pool: string[], rand: () => number): string[] {
  const unique = Array.from(new Set(pool));
  return shuffle([answer, ...distractors(unique, answer, 3, rand)], rand);
}

/**
 * Build a lesson for a set of phrases. Structure:
 *  1. recognise each phrase (target → English), or listen if a recording exists
 *  2. one tap-to-match round to consolidate
 *  3. produce each phrase (English → target), in a new order
 */
export function buildLesson(lang: LangCode, focus: Phrase[], opts: BuildOptions = {}): Exercise[] {
  const rand = opts.rand ?? Math.random;
  const recorded = opts.recorded ?? new Set<string>();
  const all = phrasesFor(lang);
  const englishPool = all.map((p) => p.english);
  const targetPool = all.map((p) => p.text);

  const recognise: Exercise[] = focus.map((phrase) =>
    recorded.has(phrase.id)
      ? { kind: 'listen', phrase, options: options(phrase.text, targetPool, rand), answer: phrase.text }
      : { kind: 'meaning', phrase, options: options(phrase.english, englishPool, rand), answer: phrase.english },
  );

  const match: Exercise[] = focus.length >= 3 ? [{ kind: 'match', pairs: shuffle(focus, rand).slice(0, 4) }] : [];

  const produce: Exercise[] = shuffle(focus, rand).map((phrase) => ({
    kind: 'say',
    phrase,
    options: options(phrase.text, targetPool, rand),
    answer: phrase.text,
  }));

  return [...recognise, ...match, ...produce];
}

export function buildUnitLesson(lang: LangCode, conceptIds: string[], opts: BuildOptions = {}): Exercise[] {
  return buildLesson(lang, phrasesFor(lang, conceptIds), opts);
}

/** Normalise for lenient comparison (case, punctuation, ellipsis, diacritics on š). */
export function normalise(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?…'’"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isCorrect(ex: Exercise, given: string): boolean {
  if (ex.kind === 'match') return true;
  return normalise(given) === normalise(ex.answer);
}
