import type { LangCode, Phrase, Progress } from '../types';
import { PHRASES } from '../content/phrases';
import { addDays, daysBetween, hashString, seededRandom } from './ids';

/**
 * Igama ("word") — a Wordle-style daily word puzzle for South African
 * languages. Same word for everyone, per language, per day; the word list cycles
 * through every eligible word before repeating. Unlike Wordle, it is a learning
 * game: a picture clue unlocks after 3 guesses, and the answer is revealed with
 * its meaning, a usage note and community pronunciation.
 */

export const MAX_GUESSES = 6;
const EPOCH = '2026-01-01';

export type Mark = 'correct' | 'present' | 'absent';

export function normalizeWord(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[^a-zšḓḽṋṱ]/g, '');
}

/** Single-word phrases with 3–10 letters are eligible. */
export function wordList(lang: LangCode): Phrase[] {
  const seen = new Set<string>();
  return PHRASES.filter((p) => p.lang === lang && !/[\s…]/.test(p.text.trim()))
    .filter((p) => {
      const w = normalizeWord(p.text);
      if (w.length < 3 || w.length > 10 || seen.has(w)) return false;
      seen.add(w);
      return true;
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** The day's puzzle for a language. */
export function dailyWord(lang: LangCode, day: string): { phrase: Phrase; word: string; number: number } {
  const list = wordList(lang);
  const order = list.map((_, i) => i);
  // Stable shuffle per language + cycle so the whole list is used before repeats.
  const n = Math.max(0, daysBetween(EPOCH, day));
  const cycle = Math.floor(n / list.length);
  const r = seededRandom(hashString(`igama:${lang}:${cycle}`));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const phrase = list[order[n % list.length]];
  return { phrase, word: normalizeWord(phrase.text), number: n + 1 };
}

/** Wordle scoring with correct duplicate-letter handling. */
export function evaluateGuess(guess: string, answer: string): Mark[] {
  const g = Array.from(guess);
  const a = Array.from(answer);
  const marks: Mark[] = g.map(() => 'absent');
  const remaining: Record<string, number> = {};
  a.forEach((ch, i) => {
    if (g[i] === ch) marks[i] = 'correct';
    else remaining[ch] = (remaining[ch] ?? 0) + 1;
  });
  g.forEach((ch, i) => {
    if (marks[i] === 'correct') return;
    if (remaining[ch]) {
      marks[i] = 'present';
      remaining[ch]--;
    }
  });
  return marks;
}

/** Best known state for every key (for colouring the on-screen keyboard). */
export function keyStates(guesses: string[], answer: string): Record<string, Mark> {
  const rank: Record<Mark, number> = { absent: 0, present: 1, correct: 2 };
  const out: Record<string, Mark> = {};
  for (const g of guesses) {
    evaluateGuess(g, answer).forEach((m, i) => {
      const ch = Array.from(g)[i];
      if (!out[ch] || rank[m] > rank[out[ch]]) out[ch] = m;
    });
  }
  return out;
}

export function keyboardRows(lang: LangCode): string[][] {
  const rows = [Array.from('qwertyuiop'), Array.from('asdfghjkl'), Array.from('zxcvbnm')];
  if (lang === 'nso' || lang === 'tn') rows[2].push('š');
  return rows;
}

const EMOJI: Record<Mark, string> = { correct: '🟩', present: '🟨', absent: '⬛' };

/** Spoiler-free share text (the Wordle grid that made it spread). */
export function shareText(langName: string, number: number, guesses: string[], answer: string, won: boolean): string {
  const grid = guesses.map((g) => evaluateGuess(g, answer).map((m) => EMOJI[m]).join('')).join('\n');
  return `Igama #${number} · ${langName} ${won ? guesses.length : 'X'}/${MAX_GUESSES}\n${grid}\nPlay offline on DigiHeritage 🇿🇦`;
}

export function puzzleKey(day: string, lang: LangCode) {
  return `${day}:${lang}`;
}

export function puzzleStats(p: Progress, lang: LangCode, today: string) {
  const entries = Object.entries(p.puzzles ?? {}).filter(([k, v]) => k.endsWith(`:${lang}`) && v.done);
  const played = entries.length;
  const won = entries.filter(([, v]) => v.won).length;
  const dist = Array.from({ length: MAX_GUESSES }, () => 0);
  entries.forEach(([, v]) => v.won && dist[v.guesses.length - 1]++);
  // current win streak counting back from today (or yesterday if today unplayed)
  let streak = 0;
  let d = today;
  if (!p.puzzles?.[puzzleKey(d, lang)]?.done) d = addDays(d, -1);
  while (p.puzzles?.[puzzleKey(d, lang)]?.won) {
    streak++;
    d = addDays(d, -1);
  }
  return { played, won, winPct: played ? Math.round((won / played) * 100) : 0, dist, streak };
}

/** Beads for a win: fewer guesses, more beads. */
export function puzzleBeads(guessCount: number): number {
  return 5 + (MAX_GUESSES - guessCount) * 2;
}
