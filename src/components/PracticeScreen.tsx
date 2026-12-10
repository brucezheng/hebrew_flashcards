// Practice: every practice the learner has unlocked (unlockedPractices), one
// click from another round. The top bar only shows it once there's one; typed
// in before then, it says practice opens up along the way.

import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import type { Lesson, Section } from '../engine/lessons';
import type { LessonProgress, PracticeProgress } from '../engine/storage';
import { HomeCard, roundsStatus } from './Home';

interface Props {
  sections: Section[];
  /** The practices unlocked so far, in course order. */
  practices: Lesson[];
  /** Whether the course has practices not unlocked yet. */
  more: boolean;
  /** Finished lessons. */
  done: LessonProgress;
  /** Rounds done in lessons meant to be repeated. */
  rounds: PracticeProgress;
}

export function PracticeScreen({ sections, practices, more, done, rounds }: Props) {
  const roundsOf = (lesson: Lesson) => rounds[lesson.id]?.rounds ?? 0;
  return (
    <section className="home practice" data-testid="practice">
      <h2 className="home-title">{ui('title.practice').text.trim()}</h2>
      {practices.length === 0 ? (
        <div className="home-card empty">
          <Markdown copy={ui('practice.none')} />
        </div>
      ) : (
        <>
          <Markdown copy={ui('practice.intro')} className="practice-intro" />
          <div className="home-cards">
            {practices.map((p) => (
              <HomeCard
                key={p.id}
                lesson={p}
                // Every card here is a practice, so its title needn't say so.
                title={p.title.replace(/^Practice:\s*/, '')}
                sections={sections}
                status={roundsStatus(p, !!done[p.id], roundsOf(p))}
                go={roundsOf(p) === 0 ? 'Start practice' : 'Practice'}
                testId="practice-card"
              />
            ))}
          </div>
          {more && <Markdown copy={ui('practice.more')} className="muted small practice-more" />}
        </>
      )}
    </section>
  );
}
