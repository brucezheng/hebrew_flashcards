import { describe, expect, it } from 'vitest';
import type { DayCounts } from '../engine/sessions';
import { deriveStreak, streakEvent, type StreakChange } from '../engine/streak';
import { noteKey } from './Streak';

const today = '2026-12-10';

/**
 * The end screen's note after each of `n` rounds finished today, on top of the
 * days before, worked out the way App's recordSession does.
 */
function notes(before: Record<string, number>, n: number) {
  const days: Record<string, DayCounts> = Object.fromEntries(Object.entries(before).map(([d, r]) => [d, { lessons: 0, rounds: r }]));
  const out: (string | null)[] = [];
  for (let i = 1; i <= n; i++) {
    const was = deriveStreak(days, today);
    const firstEver = Object.keys(days).length === 0;
    days[today] = { lessons: 0, rounds: i };
    const now = deriveStreak(days, today);
    const change: StreakChange = { event: streakEvent(was, now, firstEver), before: was };
    out.push(noteKey(now, change));
  }
  return out;
}

describe('noteKey', () => {
  it('says the fire went up only right after the round that raised it', () => {
    const steadyRun = { '2026-12-08': 3, '2026-12-09': 3 };
    expect(notes(steadyRun, 8)).toEqual([
      'streak.at-weak',
      'streak.at-weak',
      'streak.raised-steady',
      'streak.at-steady',
      'streak.at-steady',
      'streak.at-steady',
      'streak.raised-hot',
      'streak.at-hot',
    ]);
  });

  it('starts a streak, then on its first day a steady fire says come back tomorrow', () => {
    expect(notes({}, 4)).toEqual(['streak.started', 'streak.at-weak', 'streak.raised-steady-start', 'streak.at-steady']);
  });

  it('welcomes someone back after the streak went out', () => {
    expect(notes({ '2026-12-01': 3 }, 2)).toEqual(['streak.back', 'streak.at-weak']);
  });

  it('says the fire was kept going when it comes back up from embers', () => {
    // Weak on the 8th, so embers on the 9th, and today starts one lower still: out, unless it's rekindled from the 9th's embers.
    expect(notes({ '2026-12-08': 1, '2026-12-09': 0 }, 1)).toEqual(['streak.back']);
    expect(notes({ '2026-12-09': 1 }, 2)).toEqual(['streak.raised-weak', 'streak.at-weak']);
  });

  it('leaves a steady fire carried over from a hot day where it is', () => {
    expect(notes({ '2026-12-08': 3, '2026-12-09': 7 }, 3)).toEqual(['streak.at-steady', 'streak.at-steady', 'streak.at-steady']);
  });

  it('marks super-hot and super-super-hot the same way', () => {
    const got = notes({ '2026-12-09': 3 }, 50);
    expect(got[13]).toBe('streak.raised-superhot');
    expect(got[14]).toBe('streak.at-superhot');
    expect(got[48]).toBe('streak.raised-supersuperhot');
    expect(got[49]).toBe('streak.at-supersuperhot');
  });
});
