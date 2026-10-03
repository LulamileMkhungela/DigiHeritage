import type { Progress } from '../types';
import { addDays, dayKey, daysBetween, seededRandom } from './ids';
import { todayCount } from './progress';

// ---------------------------------------------------------------- Beads & shop
// "Beads" (ubuhlalu / dipheta) are the in-app currency. They are earned by
// learning AND by preserving heritage, and spent on streak protection and on
// colours for your beadwork avatar. No real money, no ads, no pay-to-win.

export const SHOP = {
  freeze: 50,
  maxFreezes: 2,
  giftFreeze: 60,
  repairPerDay: 40,
  color: 30,
} as const;

export function canBuyFreeze(p: Progress): boolean {
  return p.beads >= SHOP.freeze && p.freezes < SHOP.maxFreezes;
}

export function buyFreeze(p: Progress): Progress {
  if (!canBuyFreeze(p)) return p;
  return { ...p, beads: p.beads - SHOP.freeze, freezes: p.freezes + 1 };
}

/**
 * Streak repair: if a streak of 3+ days broke within the last 3 days and
 * freezes didn't cover it, beads can restore it (Duolingo charges gems for
 * this; we let you earn the beads by preserving heritage).
 */
export function repairInfo(p: Progress, today = dayKey()): { possible: boolean; missed: number; cost: number } {
  if (!p.lastActiveDay || p.streak < 3) return { possible: false, missed: 0, cost: 0 };
  const gap = daysBetween(p.lastActiveDay, today);
  const missed = gap - 1;
  if (missed < 1 || missed > 3 || missed <= p.freezes) return { possible: false, missed: 0, cost: 0 };
  return { possible: true, missed, cost: missed * SHOP.repairPerDay };
}

export function repairStreak(p: Progress, today = dayKey()): Progress {
  const info = repairInfo(p, today);
  if (!info.possible || p.beads < info.cost) return p;
  const covered = Array.from({ length: info.missed }, (_, i) => addDays(p.lastActiveDay!, i + 1));
  return { ...p, beads: p.beads - info.cost, lastActiveDay: addDays(today, -1), freezeLog: [...p.freezeLog, ...covered] };
}

// ---------------------------------------------------------------- Milestones

export const STREAK_MILESTONES = [
  { days: 7, beads: 30, freeze: true, title: 'Seven Suns' },
  { days: 30, beads: 100, freeze: true, title: 'Full Moon' },
  { days: 100, beads: 300, freeze: true, title: 'Hundred Fires' },
  { days: 365, beads: 1000, freeze: true, title: 'Turning of the Seasons' },
];

/** Grants any newly reached streak milestones. */
export function claimMilestones(p: Progress): { progress: Progress; reached: typeof STREAK_MILESTONES } {
  const reached = STREAK_MILESTONES.filter((m) => p.streak >= m.days && !p.streakMilestones.includes(m.days));
  if (!reached.length) return { progress: p, reached };
  let next = { ...p, streakMilestones: [...p.streakMilestones, ...reached.map((m) => m.days)] };
  for (const m of reached) {
    next = { ...next, beads: next.beads + m.beads, freezes: m.freeze ? Math.min(SHOP.maxFreezes, next.freezes + 1) : next.freezes };
  }
  return { progress: next, reached };
}

// ---------------------------------------------------------------- Daily quests

export interface QuestDef {
  id: string;
  key: string; // counter key, see bump()
  target: number;
  title: string;
  emoji: string;
  route: string;
  group: 'xp' | 'learn' | 'heritage';
}

const XP_QUESTS: QuestDef[] = [
  { id: 'xp50', key: 'xp', target: 50, title: 'Earn 50 XP', emoji: '✨', route: 'learn', group: 'xp' },
  { id: 'xp80', key: 'xp', target: 80, title: 'Earn 80 XP', emoji: '✨', route: 'learn', group: 'xp' },
  { id: 'xp120', key: 'xp', target: 120, title: 'Earn 120 XP', emoji: '🌟', route: 'learn', group: 'xp' },
];

const LEARN_QUESTS: QuestDef[] = [
  { id: 'lesson2', key: 'lesson', target: 2, title: 'Complete 2 lessons', emoji: '📚', route: 'learn', group: 'learn' },
  { id: 'perfect', key: 'perfect', target: 1, title: 'Finish a lesson with no mistakes', emoji: '🎯', route: 'learn', group: 'learn' },
  { id: 'story', key: 'story', target: 1, title: 'Read a story and answer its quiz', emoji: '📖', route: 'stories', group: 'learn' },
  { id: 'puzzle', key: 'puzzle', target: 1, title: "Solve today's Igama word puzzle", emoji: '🔤', route: 'play/igama', group: 'learn' },
  { id: 'convo', key: 'convo', target: 1, title: 'Complete a conversation', emoji: '💬', route: 'play/talk', group: 'learn' },
  { id: 'echo', key: 'echo', target: 3, title: 'Practise 3 phrases with Echo coach', emoji: '🎧', route: 'play/echo', group: 'learn' },
  { id: 'drum', key: 'drum', target: 3, title: 'Clear 3 Drum Circle patterns', emoji: '🥁', route: 'play/drum', group: 'learn' },
  { id: 'picture', key: 'picture', target: 5, title: 'Get 5 right in Picture Match', emoji: '🖼️', route: 'play/pictures', group: 'learn' },
];

const HERITAGE_QUESTS: QuestDef[] = [
  { id: 'record', key: 'record', target: 1, title: 'Preserve one story, song, recipe or picture', emoji: '🎙️', route: 'contribute', group: 'heritage' },
  { id: 'pron', key: 'pron', target: 1, title: 'Record how a phrase is said', emoji: '🔊', route: 'learn', group: 'heritage' },
  { id: 'ask', key: 'ask', target: 1, title: 'Ask or answer a community request', emoji: '📣', route: 'requests', group: 'heritage' },
  { id: 'roots', key: 'roots', target: 1, title: 'Add someone to your family tree', emoji: '🌳', route: 'roots', group: 'heritage' },
  { id: 'share', key: 'share', target: 1, title: 'Share a heritage pack', emoji: '🔄', route: 'share', group: 'heritage' },
  { id: 'interview', key: 'interview', target: 1, title: 'Ask an elder one interview question', emoji: '👵🏾', route: 'contribute?kind=oral-history&interview=1', group: 'heritage' },
];

export const ALL_QUESTS = [...XP_QUESTS, ...LEARN_QUESTS, ...HERITAGE_QUESTS];

/** Today's 3 quests — the same on every device for a given day. */
export function questsFor(day = dayKey()): QuestDef[] {
  const r = seededRandom(`quests:${day}`);
  const pick = (list: QuestDef[]) => list[Math.floor(r() * list.length)];
  return [pick(XP_QUESTS), pick(LEARN_QUESTS), pick(HERITAGE_QUESTS)];
}

export const QUEST_BEADS = 10;

export interface QuestStatus extends QuestDef {
  value: number;
  done: boolean;
  claimed: boolean;
}

export function questStatus(p: Progress, day = dayKey()): QuestStatus[] {
  const claimed = p.quests?.day === day ? p.quests.claimed : [];
  return questsFor(day).map((q) => {
    const value = Math.min(q.target, todayCount(p, q.key, day));
    return { ...q, value, done: value >= q.target, claimed: claimed.includes(q.id) };
  });
}

export function claimQuest(p: Progress, questId: string, day = dayKey()): Progress {
  const st = questStatus(p, day).find((q) => q.id === questId);
  if (!st || !st.done || st.claimed) return p;
  const base = p.quests?.day === day ? p.quests : { day, claimed: [], chest: false };
  return { ...p, beads: p.beads + QUEST_BEADS, quests: { ...base, claimed: [...base.claimed, questId] } };
}

/** Variable reward chest once all three quests are claimed. */
export function chestReward(day = dayKey()): { beads: number; freeze: boolean } {
  const r = seededRandom(`chest:${day}`);
  return { beads: 15 + Math.floor(r() * 26), freeze: r() < 0.2 };
}

export function canOpenChest(p: Progress, day = dayKey()): boolean {
  const st = questStatus(p, day);
  return st.every((q) => q.claimed) && !(p.quests?.day === day && p.quests.chest);
}

export function openChest(p: Progress, day = dayKey()): { progress: Progress; reward: { beads: number; freeze: boolean } } {
  const reward = chestReward(day);
  if (!canOpenChest(p, day)) return { progress: p, reward: { beads: 0, freeze: false } };
  return {
    progress: {
      ...p,
      beads: p.beads + reward.beads,
      freezes: reward.freeze ? Math.min(SHOP.maxFreezes, p.freezes + 1) : p.freezes,
      quests: { ...p.quests, chest: true },
    },
    reward,
  };
}

// ---------------------------------------------------------------- Weekly stats

/** Monday of the week containing `day`. */
export function weekStart(day = dayKey()): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7; // Mon=0
  return addDays(day, -dow);
}

export function weekXp(p: Progress, day = dayKey()): number {
  const start = weekStart(day);
  let total = 0;
  for (let i = 0; i < 7; i++) total += p.xpByDay[addDays(start, i)] ?? 0;
  return total;
}

/** Last 7 days of XP, oldest first. */
export function last7(p: Progress, day = dayKey()): { day: string; xp: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(day, i - 6);
    return { day: d, xp: p.xpByDay[d] ?? 0 };
  });
}

// ---------------------------------------------------------------- Reminder

/**
 * A daily reminder as an iCalendar event. Works on every phone calendar, needs
 * no push server and no account — important where data is scarce.
 */
export function reminderIcs(time: string, appUrl: string, now = new Date()): string {
  const [hh, mm] = time.split(':').map((x) => x.padStart(2, '0'));
  const d = dayKey(now).replace(/-/g, '');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DigiHeritage//Daily reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:digiheritage-daily-${d}@digiheritage.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${d}T${hh}${mm}00`,
    'DURATION:PT10M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:DigiHeritage: keep your streak 🔥',
    `DESCRIPTION:Today's Igama puzzle\\, daily quests and a 5-minute lesson are waiting. ${appUrl}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Time for DigiHeritage',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
