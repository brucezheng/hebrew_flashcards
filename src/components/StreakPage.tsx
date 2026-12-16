// The streak's own page (/streak), opened from the header flame: today's fire
// and the way to a high one, the longest streak, the last few weeks day by day,
// and how the fire works. Everything on it is computed from the session log.

import { useMemo } from 'react';
import { Markdown } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import type { DayCounts } from '../engine/sessions';
import { deriveStreak, longestStreak, OUT, streakDays, weeksUpTo, type StreakLevel } from '../engine/streak';
import { Flame, hintKey, LEVEL_CLASS, StreakProgress } from './Streak';

const line = (key: UiKey) => ui(key).text.trim();

const LEVEL_NAME: Record<StreakLevel, UiKey | null> = { [OUT]: null, 0: 'streak.legend-embers', 1: 'streak.legend-lit', 2: 'streak.legend-high' };
const CELL_CLASS: Record<StreakLevel, string> = { [OUT]: '', 0: ' embers', 1: ' lit', 2: ' high' };

export function StreakPage({ days, today }: { days: Record<string, DayCounts>; today: string }) {
  const walk = useMemo(() => streakDays(days, today), [days, today]);
  const state = deriveStreak(days, today);
  const longest = longestStreak(walk);
  const levels = useMemo(() => new Map(walk.map((d) => [d.day, d.level])), [walk]);
  const weeks = weeksUpTo(today, 12);
  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <section className="home-section streak-page" data-testid="streak-page">
      <h2>{line('title.streak')}</h2>

      <div className={`streak-today ${LEVEL_CLASS[state.level]}`}>
        <span className="streak-medal">
          <Flame level={state.level} tight />
        </span>
        <div className="streak-up-body">
          <p className="streak-up-head">
            <span className="streak-up-count">{state.length}</span> <span className="streak-up-label">{line('streak.days')}</span>
          </p>
          <p className="streak-today-hint">{line(hintKey(state))}</p>
          <StreakProgress state={state} />
        </div>
      </div>

      <p className="streak-longest" data-testid="streak-longest">
        {line('streak.longest')} <strong>{longest}</strong> {line(longest === 1 ? 'streak.day' : 'streak.days-plural')}
      </p>

      <h3>{line('streak.recent')}</h3>
      <div className="streak-strip" role="img" aria-label={line('streak.recent')}>
        <div className="streak-strip-weekdays" aria-hidden="true">
          {weekdays.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        {weeks.map((week) => (
          <div className="streak-strip-week" key={week[0]}>
            {week.map((day) => {
              const level = levels.get(day) ?? OUT;
              const name = LEVEL_NAME[level];
              const future = day > today;
              return (
                <span
                  key={day}
                  className={`streak-day${CELL_CLASS[level]}${day === today ? ' today' : ''}${future ? ' future' : ''}`}
                  title={future ? undefined : name ? `${day}: ${line(name)}` : day}
                  data-day={day}
                  data-level={level}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="streak-legend" aria-hidden="true">
        <span className="streak-day high" /> {line('streak.legend-high')}
        <span className="streak-day lit" /> {line('streak.legend-lit')}
        <span className="streak-day embers" /> {line('streak.legend-embers')}
      </p>

      <Markdown copy={ui('streak.how')} className="prose streak-how" />
    </section>
  );
}
