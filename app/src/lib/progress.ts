import type { ArchiveItem, Badge, Phrase, Progress } from '../types';
import { dayKey, daysBetween } from './ids';

// ------------------------------------------------------------------ XP rules
// Contribution is rewarded more than consumption: the app exists to grow the
// archive, so recording an elder is worth more than finishing a lesson.
export const XP = {
  correctAnswer: 10,
  lessonComplete: 20,
  perfectLesson: 15,
  storyRead: 15,
  storyQuizCorrect: 10,
  recording: 50,
  recipe: 40,
  pronunciation: 25,
  shareOut: 30,
  importItem: 5,
  verify: 20,
  endorse: 5,
  sync: 10,
} as const;

export const LEVELS = [
  { min: 0, name: 'Seed', emoji: '🌱' },
  { min: 100, name: 'Sprout', emoji: '🌿' },
  { min: 300, name: 'Sapling', emoji: '🪴' },
  { min: 700, name: 'Marula', emoji: '🌳' },
  { min: 1500, name: 'Baobab', emoji: '🌍' },
  { min: 3000, name: 'Keeper of Stories', emoji: '🔥' },
];

export function levelFor(xp: number) {
  let idx = 0;
  LEVELS.forEach((l, i) => {
    if (xp >= l.min) idx = i;
  });
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1];
  const progress = next ? (xp - current.min) / (next.min - current.min) : 1;
  return { index: idx, ...current, next, progress: Math.min(1, Math.max(0, progress)) };
}

export function emptyProgress(): Progress {
  return {
    xp: 0,
    xpByDay: {},
    streak: 0,
    bestStreak: 0,
    completedUnits: {},
    completedStories: [],
    phraseStats: {},
    badges: {},
    counters: { recordings: 0, recipes: 0, sharedPacks: 0, importedItems: 0, verifications: 0, synced: 0 },
  };
}

/** Award XP and update the daily streak. Pure: returns a new object. */
export function awardXp(p: Progress, amount: number, today: string = dayKey()): Progress {
  let streak = p.streak;
  if (!p.lastActiveDay) streak = 1;
  else {
    const gap = daysBetween(p.lastActiveDay, today);
    if (gap === 0) streak = Math.max(1, streak);
    else if (gap === 1) streak = streak + 1;
    else if (gap > 1) streak = 1;
  }
  return {
    ...p,
    xp: p.xp + amount,
    xpByDay: { ...p.xpByDay, [today]: (p.xpByDay[today] ?? 0) + amount },
    streak,
    bestStreak: Math.max(p.bestStreak, streak),
    lastActiveDay: today,
  };
}

/** Streak as it should be displayed today (0 if a day was missed). */
export function displayStreak(p: Progress, today: string = dayKey()): number {
  if (!p.lastActiveDay) return 0;
  return daysBetween(p.lastActiveDay, today) <= 1 ? p.streak : 0;
}

/** Leitner-box spaced repetition update for a single phrase. */
export function recordAnswer(p: Progress, phraseId: string, correct: boolean, now = new Date()): Progress {
  const prev = p.phraseStats[phraseId] ?? { box: 0, seen: 0, correct: 0, lastSeen: now.toISOString() };
  const box = correct ? Math.min(5, prev.box + 1) : Math.max(0, prev.box - 2);
  return {
    ...p,
    phraseStats: {
      ...p.phraseStats,
      [phraseId]: { box, seen: prev.seen + 1, correct: prev.correct + (correct ? 1 : 0), lastSeen: now.toISOString() },
    },
  };
}

/** Review interval in days per Leitner box. */
const BOX_INTERVAL = [0, 1, 2, 4, 7, 14];

/** Phrases due for review, weakest first. Unseen phrases are excluded. */
export function duePhrases(p: Progress, phrases: Phrase[], now = new Date()): Phrase[] {
  return phrases
    .filter((ph) => p.phraseStats[ph.id])
    .map((ph) => {
      const s = p.phraseStats[ph.id];
      const ageDays = (now.getTime() - new Date(s.lastSeen).getTime()) / 86_400_000;
      return { ph, s, overdue: ageDays - BOX_INTERVAL[s.box] };
    })
    .filter((x) => x.overdue >= 0 || x.s.box <= 1)
    .sort((a, b) => a.s.box - b.s.box || b.overdue - a.overdue)
    .map((x) => x.ph);
}

/** Share of phrases in a language the learner has "mastered" (box >= 3). */
export function mastery(p: Progress, phrases: Phrase[]): number {
  if (!phrases.length) return 0;
  return phrases.filter((ph) => (p.phraseStats[ph.id]?.box ?? 0) >= 3).length / phrases.length;
}

// ------------------------------------------------------------------ Badges

export const BADGES: (Badge & { test: (p: Progress, items: ArchiveItem[]) => boolean })[] = [
  { id: 'first-words', name: 'First Words', emoji: '🗣️', description: 'Complete your first lesson.', test: (p) => Object.keys(p.completedUnits).length >= 1 },
  { id: 'polyglot', name: 'Rainbow Tongue', emoji: '🌈', description: 'Complete lessons in 3 different languages.', test: (p) => new Set(Object.keys(p.completedUnits).map((k) => k.split(':')[0])).size >= 3 },
  { id: 'listener', name: 'Good Listener', emoji: '👂', description: 'Read and answer questions on 3 stories.', test: (p) => p.completedStories.length >= 3 },
  { id: 'storyteller', name: 'Storyteller', emoji: '🎙️', description: 'Record your first oral history, song or folktale.', test: (p) => p.counters.recordings >= 1 },
  { id: 'keeper-of-recipes', name: 'Keeper of Recipes', emoji: '🍲', description: 'Preserve a traditional recipe.', test: (p) => p.counters.recipes >= 1 },
  { id: 'voice-of-the-word', name: 'Voice of the Word', emoji: '🔊', description: 'Record pronunciations for 5 phrases.', test: (_p, items) => items.filter((i) => i.kind === 'pronunciation' && i.origin === 'local').length >= 5 },
  { id: 'bridge-builder', name: 'Bridge Builder', emoji: '🌉', description: 'Share a heritage pack with someone offline.', test: (p) => p.counters.sharedPacks >= 1 },
  { id: 'ubuntu', name: 'Ubuntu', emoji: '🤝', description: 'Receive 10 items from peers.', test: (p) => p.counters.importedItems >= 10 },
  { id: 'week-streak', name: 'Seven Suns', emoji: '☀️', description: 'Keep a 7-day streak.', test: (p) => p.bestStreak >= 7 },
  { id: 'custodian', name: 'Custodian', emoji: '🛡️', description: 'Verify 3 community contributions.', test: (p) => p.counters.verifications >= 3 },
];

/** Returns progress with any newly-earned badges added, plus the new badge ids. */
export function evaluateBadges(p: Progress, items: ArchiveItem[], now = new Date()): { progress: Progress; earned: string[] } {
  const earned: string[] = [];
  const badges = { ...p.badges };
  for (const b of BADGES) {
    if (!badges[b.id] && b.test(p, items)) {
      badges[b.id] = now.toISOString();
      earned.push(b.id);
    }
  }
  return { progress: earned.length ? { ...p, badges } : p, earned };
}
