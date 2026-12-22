// The streak's own page (/streak), opened from the header badge: today's fire
// and the way to its next level, the longest streak, this week as a row of
// lamps (with the days still to come greyed out, at the level the fire will have
// dropped to), the four weeks before it, and how the fire works. Everything on
// it is computed from the session log.

import { useId, useMemo } from 'react';
import { Markdown, RichText } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import type { DayCounts } from '../engine/sessions';
import { daysBetween, deriveStreak, EMBERS, HOT, LEVEL_RULES, levelAfter, longestStreak, OUT, shiftDay, STEADY, streakDays, streakStart, WEAK, weeksSince, type StreakLevel } from '../engine/streak';
import { Flame, FlameMark, hintKey, LEVEL_CLASS, StreakProgress } from './Streak';
import { comingNote, dayNote, LEVEL_NAME, todayNote } from './streakNotes';

const line = (key: UiKey) => ui(key).text.trim();

type Lit = Exclude<StreakLevel, typeof OUT>;

/** Each level's card: what a day at that level does for the streak, as a title and a line under it. */
const LEVEL_TITLE: Record<Lit, UiKey> = {
  0: 'streak.title-embers',
  1: 'streak.title-weak',
  2: 'streak.title-steady',
  3: 'streak.title-hot',
  4: 'streak.title-superhot',
  5: 'streak.title-supersuperhot',
};
const LEVEL_DOES: Record<Lit, UiKey> = {
  0: 'streak.does-embers',
  1: 'streak.does-weak',
  2: 'streak.does-steady',
  3: 'streak.does-hot',
  4: 'streak.does-superhot',
  5: 'streak.does-supersuperhot',
};
/** The levels' cards, coolest first. */
const CARDS: Lit[] = [0, 1, 2, 3, 4, 5];
/** A hot fire cooling day by day: each day's level, and what it does for the streak. Its first day is named in the page. */
const COOLING: { level: Lit; name: UiKey; does: UiKey }[] = [
  { level: HOT, name: 'streak.legend-hot', does: 'streak.cool-adds' },
  { level: STEADY, name: 'streak.legend-steady', does: 'streak.cool-adds' },
  { level: WEAK, name: 'streak.legend-weak', does: 'streak.cool-holds' },
  { level: EMBERS, name: 'streak.legend-embers', does: 'streak.cool-nearly' },
];
/** How many weeks before this one the history shows. */
const PAST_WEEKS = 4;

/** A day as a date in English, like the copy around it. */
const date = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options }).format(new Date(`${day}T12:00:00Z`));
const SHORT = { month: 'short', day: 'numeric' } as const;
/** A week's first and last day: "Dec 6 – 12", or "Nov 29 – Dec 5" when it crosses into a new month. */
const span = (week: string[]) => `${date(week[0], SHORT)} – ${week[0].slice(0, 7) === week[6].slice(0, 7) ? Number(week[6].slice(8)) : date(week[6], SHORT)}`;

/** A weekday as one letter, with its full name for screen readers. */
function Weekday({ day }: { day: string }) {
  return (
    <>
      <span aria-hidden="true">{date(day, { weekday: 'narrow' })}</span>
      <span className="visually-hidden">{date(day, { weekday: 'long' })}</span>
    </>
  );
}

export function StreakPage({ days, today }: { days: Record<string, DayCounts>; today: string }) {
  const walk = useMemo(() => streakDays(days, today), [days, today]);
  const state = deriveStreak(days, today);
  const longest = longestStreak(walk);
  const levels = useMemo(() => new Map(walk.map((d) => [d.day, d.level])), [walk]);
  /** A day's level: none for a day still to come. Today's is the streak's, which counts a day practiced after today as today. */
  const levelOn = (day: string): StreakLevel => (day > today ? OUT : day === today ? state.level : (levels.get(day) ?? OUT));
  // The first day ever practiced: the history never opens on weeks from before it.
  const first = walk.at(0)?.day;
  // The day the streak running now began. None while there's no streak.
  const started = streakStart(walk);
  const weeks = weeksSince(first, today, PAST_WEEKS + 1);
  const thisWeek = weeks[weeks.length - 1];
  const past = weeks.slice(0, -1).reverse();
  // A week with no fire in it has no lamps to show.
  const weekHasFire = thisWeek.some((day) => levelOn(day) !== OUT);
  // Days with something to say have a note, shown on hover, focus or a tap (see streakNotes.ts).
  const tomorrow = shiftDay(today, 1);
  const yesterday = shiftDay(today, -1);
  const noteId = useId();
  // The surprise levels (above hot) get a card only once one has been reached.
  const reached = Math.max(OUT, ...walk.map((d) => d.level));
  const cards = CARDS.filter((l) => l <= LEVEL_RULES.announced || l <= reached);

  return (
    <section className="home-section streak-page" data-testid="streak-page">
      <h2>{line('title.streak')}</h2>

      <div className={`streak-today ${LEVEL_CLASS[state.level]}`}>
        <span className="streak-medal">
          <Flame level={state.level} />
        </span>
        <div className="streak-up-body">
          <p className="streak-up-head">
            <span className="streak-up-count">{state.length}</span> <span className="streak-up-label">{line('streak.days')}</span>
          </p>
          {state.level >= HOT ? (
            <RichText text={ui(hintKey(state, true)).text.replaceAll('{n}', String(state.sessionsToday))} className="streak-today-hint" />
          ) : (
            <Markdown copy={ui(hintKey(state))} className="streak-today-hint" />
          )}
          {state.level === EMBERS && <p className="streak-today-keep">{line('streak.embers-keep')}</p>}
          <StreakProgress state={state} />
        </div>
      </div>

      <p className="streak-longest" data-testid="streak-longest">
        {line('streak.longest')} <strong>{longest}</strong> {line(longest === 1 ? 'streak.day' : 'streak.days-plural')}
      </p>

      {weekHasFire && (
        <>
          <h3>{line('streak.this-week')}</h3>
          <ol className="streak-week" data-testid="streak-week">
            {thisWeek.map((day) => {
              // A day still to come shows its lamp greyed out, at the level the fire will have dropped to. Hover, focus or a tap shows its note.
              const coming = day > today;
              const when = day === yesterday ? line('streak.yesterday') : date(day, { weekday: 'long' });
              const note = coming ? comingNote(state.level, today, day, when) : day === today ? todayNote(state) : dayNote(walk, day, when);
              const level = coming ? levelAfter(state.level, daysBetween(today, day)) : levelOn(day);
              const name = LEVEL_NAME[level];
              return (
                <li
                  key={day}
                  className={`streak-week-day ${LEVEL_CLASS[level]}${day === today ? ' today' : ''}${coming ? ' future' : ''}${coming && note ? ' preview' : ''}${note ? ' has-note' : ''}`}
                  data-day={day}
                  data-level={level}
                  tabIndex={note ? 0 : undefined}
                  aria-describedby={note ? `${noteId}-${day}` : undefined}
                >
                  <span className="streak-week-weekday">
                    <Weekday day={day} />
                  </span>
                  <Flame level={level} still />
                  <span className="streak-week-date">{Number(day.slice(8))}</span>
                  {name && !coming && <span className="visually-hidden">{line(name)}</span>}
                  {note && (
                    <span id={`${noteId}-${day}`} role="tooltip" className="streak-note" data-testid={day === tomorrow ? 'streak-tomorrow-note' : undefined}>
                      {note}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}

      {past.length > 0 && (
        <>
          <h3>{line('streak.past-weeks')}</h3>
          <div className="streak-past" data-testid="streak-past">
            <table>
              <thead>
                <tr>
                  <td />
                  {thisWeek.map((day) => (
                    <th key={day} scope="col">
                      <Weekday day={day} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {past.map((week) => (
                  <tr key={week[0]}>
                    <th scope="row">{span(week)}</th>
                    {week.map((day) => {
                      const level = levelOn(day);
                      const name = LEVEL_NAME[level];
                      const note = dayNote(walk, day, date(day, { weekday: 'short', ...SHORT }));
                      return (
                        <td key={day} className={note ? 'has-note' : undefined} tabIndex={note ? 0 : undefined} aria-describedby={note ? `${noteId}-${day}` : undefined} data-day={day} data-level={level}>
                          <FlameMark level={level} />
                          {name && <span className="visually-hidden">{line(name)}</span>}
                          {note && (
                            <span id={`${noteId}-${day}`} role="tooltip" className="streak-note">
                              {note}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {started && (
        <RichText
          text={line('streak.since').replaceAll('{date}', date(started, { weekday: 'long', month: 'long', day: 'numeric', ...(started.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) }))}
          className="streak-first"
        />
      )}

      <h3>{line('streak.how-title')}</h3>
      <ol className="streak-levels" data-testid="streak-levels">
        {cards.map((level) => (
          <li key={level} className={`streak-level ${LEVEL_CLASS[level]}${level === state.level ? ' today' : ''}`} data-level={level}>
            {level === state.level && <span className="streak-today-tag">{line('streak.today')}</span>}
            <div className="streak-level-top">
              <p className="streak-level-earn">
                <span className="streak-level-count">{level === EMBERS ? 0 : LEVEL_RULES.thresholds[level - 1]}</span>{' '}
                <span className="streak-level-when">{line(level === EMBERS ? 'streak.earn-embers' : 'streak.earn')}</span>
              </p>
              <Flame level={level} still />
            </div>
            <p className="streak-level-title">{line(LEVEL_TITLE[level])}</p>
            <Markdown copy={ui(LEVEL_DOES[level])} className="streak-level-does" />
          </li>
        ))}
      </ol>

      <div className="streak-cool" data-testid="streak-cool">
        <p className="streak-cool-title">{line('streak.cool-title')}</p>
        <ol className="streak-cool-steps">
          {COOLING.map(({ level, name, does }, i) => (
            <li key={level}>
              <span className="streak-cool-when">{i === 0 ? line('streak.today') : i === 1 ? line('streak.tomorrow') : line('streak.day-n').replaceAll('{n}', String(i + 1))}</span>
              <Flame level={level} still />
              {/* Hot stands for the levels above it too, once one has been reached. */}
              <span className="streak-cool-name">{line(level === HOT && reached > HOT ? 'streak.cool-hot' : name)}</span>
              <span className="streak-cool-does">{line(does)}</span>
            </li>
          ))}
        </ol>
        <Markdown copy={ui('streak.how-note')} className="streak-cool-note" />
      </div>
    </section>
  );
}
