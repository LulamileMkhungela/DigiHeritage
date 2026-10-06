import { describe, expect, it } from 'vitest';
import type { Progress } from '../types';
import { awardXp, displayStreak, duePhrases, emptyProgress, evaluateBadges, levelFor, mastery, recordAnswer } from '../lib/progress';
import { phrasesFor } from '../content/phrases';

describe('XP and streaks', () => {
  it('starts a streak on first activity and extends it on consecutive days', () => {
    let p = awardXp(emptyProgress(), 10, '2026-10-01');
    expect(p.streak).toBe(1);
    p = awardXp(p, 10, '2026-10-01');
    expect(p.streak).toBe(1);
    expect(p.xpByDay['2026-10-01']).toBe(20);
    p = awardXp(p, 10, '2026-10-02');
    expect(p.streak).toBe(2);
    p = awardXp(p, 10, '2026-10-05');
    expect(p.streak).toBe(1);
    expect(p.bestStreak).toBe(2);
    expect(p.xp).toBe(40);
  });

  it('shows 0 streak after a missed day, without mutating stored streak', () => {
    const p = awardXp(awardXp(emptyProgress(), 5, '2026-10-01'), 5, '2026-10-02');
    expect(displayStreak(p, '2026-10-03')).toBe(2);
    expect(displayStreak(p, '2026-10-04')).toBe(0);
  });

  it('computes levels', () => {
    expect(levelFor(0).name).toBe('Seed');
    expect(levelFor(150).name).toBe('Sprout');
    expect(levelFor(150).progress).toBeCloseTo(0.25);
    expect(levelFor(99999).next).toBeUndefined();
  });
});

describe('spaced repetition', () => {
  it('moves phrases between Leitner boxes and reports mastery', () => {
    const zu = phrasesFor('zu');
    let p = emptyProgress();
    for (let i = 0; i < 3; i++) p = recordAnswer(p, zu[0].id, true);
    expect(p.phraseStats[zu[0].id].box).toBe(3);
    p = recordAnswer(p, zu[0].id, false);
    expect(p.phraseStats[zu[0].id].box).toBe(1);
    p = recordAnswer(p, zu[1].id, false);
    expect(duePhrases(p, zu).map((x) => x.id)).toContain(zu[1].id);
    expect(mastery(p, zu)).toBe(0);
  });
});

describe('badges', () => {
  it('awards badges once', () => {
    let p: Progress = { ...emptyProgress(), completedUnits: { 'zu:greetings': 1 } };
    const r1 = evaluateBadges(p, []);
    expect(r1.earned).toContain('first-words');
    p = r1.progress;
    expect(evaluateBadges(p, []).earned).toEqual([]);
  });
});
