import { describe, expect, it } from 'vitest';
import { awardXp, bump, displayStreak, emptyProgress, todayCount } from '../lib/progress';
import { ALL_QUESTS, SHOP, buyFreeze, canOpenChest, chestReward, claimMilestones, claimQuest, openChest, questStatus, questsFor, reminderIcs, repairInfo, repairStreak, weekStart, weekXp } from '../lib/engage';
import { dailyPrompt, easterSunday, heritageDayOn, heritageDays, upcoming } from '../lib/calendar';
import { addDays, seededRandom } from '../lib/ids';

describe('streak freezes, repair and milestones', () => {
  it('a freeze covers one missed day and keeps the streak', () => {
    let p = { ...emptyProgress(), beads: 100 };
    p = awardXp(p, 10, '2026-10-01');
    p = awardXp(p, 10, '2026-10-02');
    p = buyFreeze(p);
    expect(p.freezes).toBe(1);
    expect(p.beads).toBe(100 - SHOP.freeze);
    expect(displayStreak(p, '2026-10-04')).toBe(2); // 1 missed day, covered
    p = awardXp(p, 10, '2026-10-04');
    expect(p.streak).toBe(3);
    expect(p.freezes).toBe(0);
    expect(p.freezeLog).toEqual(['2026-10-03']);
  });

  it('without enough freezes the streak resets', () => {
    let p = { ...emptyProgress(), freezes: 1 };
    p = awardXp(p, 10, '2026-10-01');
    expect(displayStreak(p, '2026-10-04')).toBe(0); // 2 missed, 1 freeze
    p = awardXp(p, 10, '2026-10-04');
    expect(p.streak).toBe(1);
    expect(p.freezes).toBe(1);
  });

  it('caps equipped freezes', () => {
    let p = { ...emptyProgress(), beads: 1000 };
    for (let i = 0; i < 5; i++) p = buyFreeze(p);
    expect(p.freezes).toBe(SHOP.maxFreezes);
  });

  it('repairs a recently broken streak for beads', () => {
    let p = emptyProgress();
    for (let d = 1; d <= 5; d++) p = awardXp(p, 10, `2026-10-0${d}`);
    p = { ...p, beads: 200 };
    const info = repairInfo(p, '2026-10-08');
    expect(info).toEqual({ possible: true, missed: 2, cost: 2 * SHOP.repairPerDay });
    p = repairStreak(p, '2026-10-08');
    expect(displayStreak(p, '2026-10-08')).toBe(5);
    p = awardXp(p, 10, '2026-10-08');
    expect(p.streak).toBe(6);
    expect(repairInfo(p, '2026-10-08').possible).toBe(false);
  });

  it('grants streak milestones once', () => {
    let p = emptyProgress();
    for (let d = 0; d < 7; d++) p = awardXp(p, 10, addDays('2026-10-01', d));
    const r = claimMilestones(p);
    expect(r.reached.map((m) => m.days)).toEqual([7]);
    expect(r.progress.beads).toBe(p.beads + 30);
    expect(r.progress.freezes).toBe(1);
    expect(claimMilestones(r.progress).reached).toHaveLength(0);
  });
});

describe('daily quests', () => {
  it('are deterministic per day and drawn from three groups', () => {
    const a = questsFor('2026-10-03');
    expect(a).toEqual(questsFor('2026-10-03'));
    expect(a.map((q) => q.group)).toEqual(['xp', 'learn', 'heritage']);
    const days = Array.from({ length: 30 }, (_, i) => questsFor(addDays('2026-10-01', i)).map((q) => q.id).join());
    expect(new Set(days).size).toBeGreaterThan(10);
    expect(ALL_QUESTS.every((q) => q.route && q.target > 0)).toBe(true);
  });

  it('track counters, can be claimed once, and unlock a chest', () => {
    const day = '2026-10-03';
    let p = emptyProgress();
    const qs = questsFor(day);
    expect(questStatus(p, day).every((q) => !q.done)).toBe(true);
    for (const q of qs) {
      if (q.key === 'xp') p = awardXp(p, q.target, day);
      else p = bump(p, q.key, q.target, day);
    }
    expect(questStatus(p, day).every((q) => q.done)).toBe(true);
    const before = p.beads;
    for (const q of qs) p = claimQuest(p, q.id, day);
    expect(p.beads).toBe(before + 30);
    expect(claimQuest(p, qs[0].id, day).beads).toBe(p.beads); // no double claim
    expect(canOpenChest(p, day)).toBe(true);
    const { progress, reward } = openChest(p, day);
    expect(reward).toEqual(chestReward(day));
    expect(progress.beads).toBe(p.beads + reward.beads);
    expect(canOpenChest(progress, day)).toBe(false);
  });

  it('daily counters reset on a new day', () => {
    let p = bump(emptyProgress(), 'lesson', 1, '2026-10-03');
    expect(todayCount(p, 'lesson', '2026-10-03')).toBe(1);
    expect(todayCount(p, 'lesson', '2026-10-04')).toBe(0);
    p = bump(p, 'lesson', 1, '2026-10-04');
    expect(todayCount(p, 'lesson', '2026-10-04')).toBe(1);
  });
});

describe('weeks, reminders, rng', () => {
  it('computes the Monday week start and weekly XP', () => {
    expect(weekStart('2026-10-03')).toBe('2026-09-28'); // Saturday → Monday
    expect(weekStart('2026-09-28')).toBe('2026-09-28');
    let p = awardXp(emptyProgress(), 30, '2026-09-27'); // previous week (Sunday)
    p = awardXp(p, 20, '2026-09-28');
    p = awardXp(p, 25, '2026-10-03');
    expect(weekXp(p, '2026-10-03')).toBe(45);
  });

  it('creates a valid daily iCalendar reminder', () => {
    const ics = reminderIcs('7:30', 'https://example.org/', new Date(2026, 9, 3, 12));
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('DTSTART:20261003T073000');
    expect(ics.split('\r\n').length).toBeGreaterThan(10);
  });

  it('seeded random is deterministic', () => {
    const a = seededRandom('x');
    const b = seededRandom('x');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('heritage calendar', () => {
  it('computes Easter correctly', () => {
    expect(easterSunday(2024)).toBe('2024-03-31');
    expect(easterSunday(2025)).toBe('2025-04-20');
    expect(easterSunday(2026)).toBe('2026-04-05');
    expect(easterSunday(2027)).toBe('2027-03-28');
  });

  it('lists SA public holidays incl. Good Friday, Family Day and Sunday→Monday rule', () => {
    const days = heritageDays(2026);
    const pub = days.filter((d) => d.publicHoliday && !d.observed);
    expect(pub).toHaveLength(12);
    expect(days.find((d) => d.name === 'Good Friday')?.date).toBe('2026-04-03');
    expect(days.find((d) => d.name === 'Family Day')?.date).toBe('2026-04-06');
    // 9 Aug 2026 is a Sunday → Monday 10 Aug is also a holiday
    expect(days.find((d) => d.date === '2026-08-10')?.observed).toBe(true);
    for (const o of days.filter((d) => d.observed)) {
      const [y, m, dd] = o.date.split('-').map(Number);
      expect(new Date(y, m - 1, dd).getDay()).toBe(1);
    }
    expect(heritageDayOn('2026-09-24')?.name).toBe('Heritage Day');
  });

  it('finds upcoming days across the year end and gives a prompt every day', () => {
    const up = upcoming('2026-12-27', 3);
    expect(up[0].date).toBe('2027-01-01');
    expect(up[0].inDays).toBe(5);
    expect(dailyPrompt('2026-09-24').day?.name).toBe('Heritage Day');
    expect(dailyPrompt('2026-10-07').text.length).toBeGreaterThan(10);
  });
});
