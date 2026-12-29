// Practice: every practice the learner has unlocked (unlockedPractices), one
// click from another round. What's recommended comes first, as big cards like
// Home's: today's verse and the words ready for review, when Vocab has them
// (practiceVocab), then the recommended practice. The first card is labeled
// Recommended. The rest of the practices follow as tiles like the ones in Lessons. The top bar
// only shows Practice once there's one; typed in before then, it says practice
// opens up along the way.

import { ui, type UiKey } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { targetStage, type Lesson, type Section } from '../engine/lessons';
import type { VocabCard } from '../engine/whatsNext';
import type { LessonProgress, PracticeProgress } from '../engine/storage';
import { LessonTile } from './CourseOutline';
import { HomeCard } from './Home';
import { PracticeStats } from './PracticeStats';
import type { ReadTogether } from '../engine/phraseReading';
import { PracticeTarget } from './PracticeTarget';
import { VocabNextCard } from './WhatsNext';

const text = (key: UiKey) => ui(key).text.trim();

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
  /** From Vocab, before the practice: today's verse and the words ready for review (practiceVocab). None in builds without Vocab. */
  vocab?: VocabCard[];
}

export function PracticeScreen({ sections, practices, recommended, more, done, rounds, together, vocab = [] }: Props) {
  const roundsOf = (lesson: Lesson) => rounds[lesson.id]?.rounds ?? 0;
  const others = practices.filter((p) => p !== recommended);
  // Every practice here is one, so its title needn't say so.
  const titleOf = (p: Lesson) => p.title.replace(/^Practice:\s*/, '');
  return (
    <section className="home practice" data-testid="practice">
      <h2 className="home-title">{text('title.practice')}</h2>
      {vocab.length > 0 && (
        <div className="home-cards practice-vocab">
          {vocab.map((card, i) => {
            // Its own label says where it's from, which for a review is Vocab ("Practice" would say nothing here).
            const label = card.screen === 'review' ? text('title.vocab') : card.label;
            return <VocabNextCard key={card.screen} card={card} label={i === 0 ? `${text('practice.recommended')} · ${label}` : label} testId="practice-vocab" />;
          })}
        </div>
      )}
      {practices.length === 0 && (
        <div className="home-card empty">
          <Markdown copy={ui('practice.none')} />
        </div>
      )}
      {recommended && (
        <HomeCard
          label={text(vocab.length > 0 ? 'title.practice' : 'practice.recommended')}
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
