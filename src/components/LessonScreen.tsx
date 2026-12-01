import { useEffect, useState } from 'react';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { advance, startPractice, type Lesson, type LessonItem, type Practice, type Question } from '../engine/lessons';
import { He, HebrewText, PlayButton, SpokenWord } from './Hebrew';
import { isTypingTarget } from './StudySession';
import { Translit } from './Translit';

type Phase =
  | { name: 'intro' }
  | { name: 'teach'; index: number }
  | { name: 'ready' }
  | { name: 'practice' }
  | { name: 'done' };

interface Props {
  lesson: Lesson;
  next?: Lesson;
  lookAlikes: string[][];
  autoPlay: boolean;
  onComplete: (lessonId: string) => void;
  onOpen: (lessonId: string) => void;
  onExit: () => void;
}

export function LessonScreen({ lesson, next, lookAlikes, autoPlay, onComplete, onOpen, onExit }: Props) {
  const [phase, setPhase] = useState<Phase>({ name: 'intro' });
  const [practice, setPractice] = useState<Practice | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const question = phase.name === 'practice' ? practice?.queue[0] : undefined;

  const beginPractice = () => {
    setPractice(startPractice(lesson, lookAlikes));
    setChosen(null);
    setPhase({ name: 'practice' });
  };

  const forward = () => {
    if (phase.name === 'intro') {
      if (lesson.items.length > 0) setPhase({ name: 'teach', index: 0 });
      else beginPractice();
    } else if (phase.name === 'teach') {
      if (phase.index + 1 < lesson.items.length) setPhase({ name: 'teach', index: phase.index + 1 });
      else setPhase({ name: 'ready' });
    } else if (phase.name === 'ready') {
      beginPractice();
    }
  };

  const back = () => {
    if (phase.name === 'teach') setPhase(phase.index === 0 ? { name: 'intro' } : { name: 'teach', index: phase.index - 1 });
    else if (phase.name === 'ready') setPhase({ name: 'teach', index: lesson.items.length - 1 });
  };

  const choose = (id: string) => {
    if (!question || chosen) return;
    setChosen(id);
    if (autoPlay) speaker.speak(question.item.hebrewName);
  };

  const proceed = () => {
    if (!practice || !question || !chosen) return;
    const after = advance(practice, chosen === question.item.id, lesson, lookAlikes);
    setPractice(after);
    setChosen(null);
    if (after.queue.length === 0) {
      onComplete(lesson.id);
      setPhase({ name: 'done' });
    }
  };

  // What S plays. While a letter is on screen waiting to be named, its name would give the answer away.
  const audio =
    phase.name === 'teach'
      ? lesson.items[phase.index].hebrewName
      : question && (chosen || question.direction === 'letter')
        ? question.item.hebrewName
        : null;

  useEffect(() => () => void speaker.stop(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const go = e.key === 'Enter' || e.key === ' ';
      if (e.key === 's' || e.key === 'S') {
        if (audio && speaker.canPlay(audio)) {
          e.preventDefault();
          speaker.speak(audio);
        }
      } else if (question) {
        const n = Number(e.key);
        if (!chosen && n >= 1 && n <= question.options.length) {
          e.preventDefault();
          choose(question.options[n - 1].id);
        } else if (chosen && go) {
          e.preventDefault(); // don't also "click" a focused button
          proceed();
        }
      } else if (go && phase.name !== 'done') {
        e.preventDefault();
        forward();
      }
    };
    const swallowSpaceUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && !isTypingTarget(e.target)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', swallowSpaceUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', swallowSpaceUp);
    };
  });

  const heading = (
    <p className="lesson-kicker">
      Lesson {lesson.number} · {lesson.title}
    </p>
  );

  if (phase.name === 'intro') {
    return (
      <div className="lesson" data-testid="lesson-intro">
        <h2>
          Lesson {lesson.number}: {lesson.title}
        </h2>
        <div className="prose">
          {lesson.intro.map((p, i) => (
            <p key={i}>
              <HebrewText text={p} />
            </p>
          ))}
        </div>
        {lesson.items.length > 0 && <LetterList items={lesson.items} className="letter-strip" />}
        <div className="row">
          <button type="button" className="primary" onClick={forward}>
            {lesson.items.length > 0 ? 'Start the lesson' : 'Start practice'} <kbd>Enter</kbd>
          </button>
          {lesson.items.length > 0 && (
            <button type="button" className="secondary" onClick={beginPractice}>
              Skip to practice
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase.name === 'teach') {
    const item = lesson.items[phase.index];
    const last = phase.index === lesson.items.length - 1;
    return (
      <div className="lesson" data-testid="lesson-teach">
        {heading}
        <p className="muted small">
          Letter {phase.index + 1} of {lesson.items.length}
        </p>
        <TeachCard key={item.id} item={item} autoPlay={autoPlay} />
        <div className="row lesson-nav">
          <button type="button" className="secondary" onClick={back}>
            Back
          </button>
          <button type="button" className="primary" onClick={forward}>
            {last ? 'See all the letters' : 'Next letter'} <kbd>Enter</kbd>
          </button>
        </div>
        <p className="keys-hint">
          <kbd>Enter</kbd> next · <kbd>S</kbd> hear the name · <kbd>Esc</kbd> leave
        </p>
      </div>
    );
  }

  if (phase.name === 'ready') {
    return (
      <div className="lesson" data-testid="lesson-ready">
        {heading}
        <h2>Your letters</h2>
        <p className="muted">In alphabetical order. Click a letter to hear its name.</p>
        <LetterGrid items={lesson.items} />
        <div className="prose">
          <p>
            Now practice. First name each letter, then pick each letter out by its name. A letter you miss comes back a
            few questions later, and the lesson is done when you have every one right.
          </p>
        </div>
        <div className="row">
          <button type="button" className="secondary" onClick={back}>
            Back
          </button>
          <button type="button" className="primary" onClick={beginPractice}>
            Start practice <kbd>Enter</kbd>
          </button>
        </div>
      </div>
    );
  }

  if (phase.name === 'done' && practice) {
    return (
      <div className="session-done" data-testid="lesson-done">
        <h2>Lesson complete</h2>
        <p>
          {lesson.review
            ? `You got all ${lesson.practiceItems.length} letters and final forms right.`
            : `You can name all ${lesson.items.length} letters and pick each one out by name.`}{' '}
          {practice.missed === 0 ? 'No misses.' : `${practice.missed} miss${practice.missed === 1 ? '' : 'es'} along the way.`}
        </p>
        <div className="row">
          {next && (
            <button type="button" className="primary" onClick={() => onOpen(next.id)}>
              Next: Lesson {next.number}, {next.title}
            </button>
          )}
          <button type="button" className={next ? 'secondary' : ''} onClick={beginPractice}>
            Practice again
          </button>
          <button type="button" className="secondary" onClick={onExit}>
            Home
          </button>
        </div>
      </div>
    );
  }

  if (!practice || !question) return null;
  return (
    <div className="session lesson">
      <div className="session-bar">
        <span className="mode-badge">
          Lesson {lesson.number} · practice
        </span>
        <span className="count" data-testid="progress">
          {practice.correct} / {practice.total}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${(100 * practice.correct) / practice.total}%` }} />
      </div>
      <QuestionCard key={`${practice.correct + practice.missed}`} question={question} chosen={chosen} onChoose={choose} />
      {chosen && (
        <div className="actions">
          <button type="button" className="primary wide" onClick={proceed}>
            Continue <kbd>Enter</kbd>
          </button>
        </div>
      )}
      <p className="keys-hint">
        <kbd>1</kbd>–<kbd>4</kbd> answer · <kbd>Enter</kbd> continue · <kbd>S</kbd> audio · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

function TeachCard({ item, autoPlay }: { item: LessonItem; autoPlay: boolean }) {
  useEffect(() => {
    if (autoPlay) speaker.speak(item.hebrewName);
  }, [item, autoPlay]);
  return (
    <div className="card teach-card">
      <div className="card-front">
        <He className="teach-glyph">{item.id}</He>
        <PlayButton text={item.hebrewName} label={`Say ${item.name}`} />
      </div>
      <div className="card-back">
        <p className="gloss">{item.name}</p>
        <dl className="details">
          <div>
            <dt>Sound</dt>
            <dd>{item.sound}</dd>
          </div>
          <div>
            <dt>Transliteration</dt>
            <dd>
              <Translit text={item.translit} />
            </dd>
          </div>
          <div>
            <dt>Hebrew name</dt>
            <dd>
              <SpokenWord text={item.hebrewName} /> <span className="detail-gloss">({item.nameTranslit})</span>
            </dd>
          </div>
        </dl>
        <p className="teach-tip">
          <HebrewText text={item.tip} />
        </p>
      </div>
    </div>
  );
}

/**
 * A lesson's letters as a list, left to right in alphabetical order. Each letter
 * is set on its own; the list itself is not Hebrew text, so it isn't right to left.
 */
export function LetterList({ items, className }: { items: LessonItem[]; className: string }) {
  return (
    <span className={className}>
      {items.map((i) => (
        <He key={i.id}>{i.id}</He>
      ))}
    </span>
  );
}

function LetterGrid({ items }: { items: LessonItem[] }) {
  const sp = useSpeaker();
  return (
    <ul className="letter-grid">
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            className="letter-tile"
            disabled={!sp.canPlay(item.hebrewName)}
            title={`Hear "${item.name}"`}
            onClick={() => sp.speak(item.hebrewName)}
          >
            <He>{item.id}</He>
            <span className="letter-tile-name">{item.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function QuestionCard({ question, chosen, onChoose }: { question: Question; chosen: string | null; onChoose: (id: string) => void }) {
  const { item, direction, options } = question;
  return (
    <div className="card quiz-card" data-answer={item.id} data-direction={direction}>
      {direction === 'name' ? (
        <>
          <p className="quiz-prompt">What is this letter called?</p>
          <div className="card-front">
            <He className="quiz-glyph">{item.id}</He>
            {chosen && <PlayButton text={item.hebrewName} />}
          </div>
        </>
      ) : (
        <>
          <p className="quiz-prompt">Which letter is this?</p>
          <div className="card-front">
            <span className="quiz-name">{item.name}</span>
            <PlayButton text={item.hebrewName} />
          </div>
        </>
      )}
      <div className={`options ${direction === 'letter' ? 'options-letters' : ''}`}>
        {options.map((o, i) => {
          const state = !chosen ? '' : o.id === item.id ? 'right' : o.id === chosen ? 'wrong' : 'dim';
          return (
            <button
              key={o.id}
              type="button"
              className={`option ${state}`}
              data-item={o.id}
              disabled={chosen !== null}
              onClick={() => onChoose(o.id)}
            >
              <kbd>{i + 1}</kbd>
              {direction === 'name' ? o.name : <He>{o.id}</He>}
            </button>
          );
        })}
      </div>
      {chosen && <Feedback question={question} chosen={chosen} />}
    </div>
  );
}

function Feedback({ question, chosen }: { question: Question; chosen: string }) {
  const { item } = question;
  const right = chosen === item.id;
  const picked = question.options.find((o) => o.id === chosen)!;
  return (
    <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{right ? 'Correct' : 'Not quite'}</p>
      {right ? (
        <p>
          <He className="inline-he">{item.id}</He> is {item.name}: {item.sound}.
        </p>
      ) : (
        <>
          <div className="compare">
            <figure>
              <He>{item.id}</He>
              <figcaption>{item.name}</figcaption>
            </figure>
            <figure className="yours">
              <He>{picked.id}</He>
              <figcaption>{picked.name} (your answer)</figcaption>
            </figure>
          </div>
          <p className="note">
            <HebrewText text={item.tip} />
          </p>
        </>
      )}
    </div>
  );
}
