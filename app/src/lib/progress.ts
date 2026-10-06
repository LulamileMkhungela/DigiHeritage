import type { ArchiveItem, Badge, Phrase, Progress } from '../types';
import { addDays, dayKey, daysBetween } from './ids';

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
    beads: 20,
    freezes: 0,
    freezeLog: [],
    today: { day: '', counts: {} },
    quests: { day: '', claimed: [], chest: false },
    streakMilestones: [],
    puzzles: {},
    avatar: [],
    unlockedColors: [0, 1, 2],
    giftsReceived: [],
    bestDrum: 0,
    bestEcho: {},
    counters: { recordings: 0, recipes: 0, sharedPacks: 0, importedItems: 0, verifications: 0, synced: 0 },
  };
}

/** Award XP and update the daily streak. Pure: returns a new object.
 * Missed days are covered by equipped Streak Freezes when available. */
export function awardXp(p: Progress, amount: number, today: string = dayKey()): Progress {
  let streak = p.streak;
  let freezes = p.freezes ?? 0;
  let freezeLog = p.freezeLog ?? [];
  if (!p.lastActiveDay) streak = 1;
  else {
    const gap = daysBetween(p.lastActiveDay, today);
    if (gap === 0) streak = Math.max(1, streak);
    else if (gap === 1) streak = streak + 1;
    else if (gap > 1) {
      const missed = gap - 1;
      if (freezes >= missed && streak > 0) {
        freezes -= missed;
        freezeLog = [...freezeLog, ...Array.from({ length: missed }, (_, i) => addDays(p.lastActiveDay!, i + 1))];
        streak = streak + 1;
      } else streak = 1;
    }
  }
  return {
    ...p,
    xp: p.xp + amount,
    xpByDay: { ...p.xpByDay, [today]: (p.xpByDay[today] ?? 0) + amount },
    streak,
    bestStreak: Math.max(p.bestStreak, streak),
    lastActiveDay: today,
    freezes,
    freezeLog,
  };
}

/** Streak as it should be displayed today (0 if missed days aren't covered by freezes). */
export function displayStreak(p: Progress, today: string = dayKey()): number {
  if (!p.lastActiveDay) return 0;
  const gap = daysBetween(p.lastActiveDay, today);
  if (gap <= 1) return p.streak;
  return gap - 1 <= (p.freezes ?? 0) ? p.streak : 0;
}

/** Increment a per-day activity counter (resets automatically each day). */
export function bump(p: Progress, key: string, n = 1, today: string = dayKey()): Progress {
  const counts = p.today?.day === today ? { ...p.today.counts } : {};
  counts[key] = (counts[key] ?? 0) + n;
  return { ...p, today: { day: today, counts } };
}

/** Set a per-day counter to at least `value` (for "best today" style goals). */
export function bumpMax(p: Progress, key: string, value: number, today: string = dayKey()): Progress {
  const counts = p.today?.day === today ? { ...p.today.counts } : {};
  counts[key] = Math.max(counts[key] ?? 0, value);
  return { ...p, today: { day: today, counts } };
}

export function todayCount(p: Progress, key: string, today: string = dayKey()): number {
  if (key === 'xp') return p.xpByDay[today] ?? 0;
  return p.today?.day === today ? (p.today.counts[key] ?? 0) : 0;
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
  { id: 'month-streak', name: 'Full Moon', emoji: '🌕', description: 'Keep a 30-day streak.', test: (p) => p.bestStreak >= 30 },
  { id: 'wordsmith', name: 'Wordsmith', emoji: '🔤', description: 'Solve 5 Igama daily puzzles.', test: (p) => Object.values(p.puzzles ?? {}).filter((x) => x.won).length >= 5 },
  { id: 'drummer', name: 'Heartbeat Drummer', emoji: '🥁', description: 'Reach level 5 in the Drum Circle.', test: (p) => (p.bestDrum ?? 0) >= 5 },
  { id: 'roots', name: 'Deep Roots', emoji: '🌳', description: 'Add 5 people to your family tree.', test: (p) => (p.counters.rootsPeople ?? 0) >= 5 },
  { id: 'askari', name: 'Answer Bearer', emoji: '📣', description: 'Answer 3 community requests.', test: (p) => (p.counters.answers ?? 0) >= 3 },
  { id: 'custodian', name: 'Custodian', emoji: '🛡️', description: 'Verify 3 community contributions.', test: (p) => p.counters.verifications >= 3 },
  { id: 'curator', name: 'Heritage Curator', emoji: '📁', description: 'Group 3 cultural items into collections.', test: (p) => (p.counters.itemsGrouped ?? 0) >= 3 },
  { id: 'community-voice', name: 'Kraal Voice', emoji: '🗣️', description: 'Share a story, recipe or game to the community Kraal.', test: (p) => (p.counters.postsCreated ?? 0) >= 1 },
  { id: 'clan-circle', name: 'Circle Keeper', emoji: '⭕', description: 'Join an indigenous cultural community circle.', test: (p) => (p.joinedGroups?.length ?? 0) >= 1 },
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
