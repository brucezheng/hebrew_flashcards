// Practice: every practice the learner has unlocked (unlockedPractices), one
// click from another round. The recommended one comes first, as a big card
// like Home's; the rest follow as tiles like the ones in Lessons. The top bar
// only shows Practice once there's one; typed in before then, it says practice
// opens up along the way.
//
// Once the Bible reader is open it comes first instead (ReaderCard), with no
// recommended practice, and the reading practices that led to it aren't listed:
// what they read is in the reader. They're still in Lessons.

import type { ReactNode } from 'react';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { targetStage, type Lesson, type Section } from '../engine/lessons';
import type { LessonProgress, PracticeProgress } from '../engine/storage';
import { LessonTile } from './CourseOutline';
import { HomeCard } from './Home';
import { PracticeStats } from './PracticeStats';
import type { ReadTogether } from '../engine/phraseReading';
import { PracticeTarget } from './PracticeTarget';

interface Props {
  sections: Section[];
  /** The practices unlocked so far, in course order. */
  practices: Lesson[];
  /** The one to do now, one of `practices`: the practice Home shows. */
  recommended?: Lesson;
  /** Whether the course has practices not unlocked yet. */
  more: boolean;
  /** Finished lessons. */
  done: LessonProgress;
  /** Rounds done in lessons meant to be repeated. */
  rounds: PracticeProgress;
  /** What the reading practices have read between them, for one that's recommended (readingTogether). */
  together?: ReadTogether;
  /** The Bible reader's card, once it's open. */
  reader?: ReactNode;
}

export function PracticeScreen({ sections, practices, recommended: suggested, more, done, rounds, together, reader }: Props) {
  const recommended = reader ? undefined : suggested;
  const roundsOf = (lesson: Lesson) => rounds[lesson.id]?.rounds ?? 0;
  const others = practices.filter((p) => p !== recommended && !(reader && p.rounds?.phrases));
  // Every practice here is one, so its title needn't say so.
  const titleOf = (p: Lesson) => p.title.replace(/^Practice:\s*/, '');
  return (
    <section className="home practice" data-testid="practice">
      <h2 className="home-title">{ui('title.practice').text.trim()}</h2>
      {practices.length === 0 && (
        <div className="home-card empty">
          <Markdown copy={ui('practice.none')} />
        </div>
      )}
      {reader}
      {recommended && (
        <HomeCard
          label="Recommended"
          lesson={recommended}
          title={titleOf(recommended)}
          sections={sections}
          status={done[recommended.id] ? 'Done' : ''}
          go={roundsOf(recommended) === 0 ? 'Start practice' : 'Practice'}
          testId="practice-recommended"
          mark={
            <PracticeTarget
              stage={targetStage(roundsOf(recommended), recommended.rounds?.toComplete ?? 1, !!done[recommended.id])}
              className="home-card-mark"
            />
          }
        >
          <PracticeStats lesson={recommended} record={rounds[recommended.id]} completed={!!done[recommended.id]} together={recommended.rounds?.phrases ? together : undefined} />
        </HomeCard>
      )}
      {others.length > 0 && (
        <>
          <h3 className="practice-others">Other Practice Sessions</h3>
          <ol className="lesson-list" data-testid="practice-others">
            {others.map((p) => (
              <li key={p.id}>
                <LessonTile lesson={p} title={titleOf(p)} done={!!done[p.id]} rounds={roundsOf(p)} next={false} locked={false} />
              </li>
            ))}
          </ol>
        </>
      )}
      {practices.length > 0 && more && <Markdown copy={ui('practice.more')} className="muted small practice-more" />}
    </section>
  );
}
