import { useEffect, useState } from 'react';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { advance, answerOf, ask, progressThrough, startPractice, type Length, type Lesson, type LessonItem, type Practice, type Question } from '../engine/lessons';
import { answerQuiz, startQuiz, type Quiz } from '../engine/quiz';
import { ROUNDS_TO_COMPLETE, type WordPractice } from '../engine/words';
import type { PracticeRecord } from '../engine/storage';
import { ui } from '../copy/content';
import { EditOnly } from '../copy/editor';
import { Markdown, RichText } from '../copy/Markdown';
import { He, PlayButton, SpokenWord } from './Hebrew';
import { Confetti } from './Confetti';
import { isTypingTarget } from './StudySession';
import { Translit } from './Translit';
import { WordPracticeSession } from './WordPractice';

type Phase =
  | { name: 'intro' }
  | { name: 'page'; index: number }
  | { name: 'teach'; index: number }
  /** Straight after a letter's page: pick that letter by its name. */
  | { name: 'check'; index: number }
  | { name: 'ready' }
  | { name: 'practice' }
  /** Words lessons: type words' transliterations. `run` gives each round fresh words. */
  | { name: 'words'; run: number }
  | { name: 'quiz' }
  | { name: 'done' };

interface Props {
  lesson: Lesson;
  next?: Lesson;
  lookAlikes: string[][];
  autoPlay: boolean;
  onComplete: (lessonId: string) => void;
  /** Words lessons: rounds done so far, and the words to bring back. */
  practice?: PracticeRecord;
  /** Whether the lesson has been completed (now or before). */
  completed: boolean;
  /** Whether a lesson has been finished: a words lesson's later words wait for the lessons that teach what they need. */
  isDone: (lessonId: string) => boolean;
  /** Words lessons: a round is over. Counting it (and completing the lesson) is up to the caller. */
  onRound: (lessonId: string, round: WordPractice) => void;
  onOpen: (lessonId: string) => void;
  onExit: () => void;
}

export function LessonScreen({ lesson, next, lookAlikes, autoPlay, onComplete, practice: record, completed, isDone, onRound, onOpen, onExit }: Props) {
  const [phase, setPhase] = useState<Phase>({ name: 'intro' });
  const [practice, setPractice] = useState<Practice | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  // Reading lessons' true/false quiz.
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  /** The quiz option chosen, by index. */
  const [tfChosen, setTfChosen] = useState<number | null>(null);
  const tfQuestion = phase.name === 'quiz' && quiz && lesson.quiz ? lesson.quiz.questions[quiz.queue[0]] : undefined;
  const [checkQuestion, setCheckQuestion] = useState<Question | null>(null);
  const [wordRuns, setWordRuns] = useState(0);
  const question =
    phase.name === 'practice' ? practice?.queue[0] : phase.name === 'check' ? (checkQuestion ?? undefined) : undefined;

  const beginPractice = () => {
    if (lesson.kind === 'words') {
      setPhase({ name: 'words', run: wordRuns });
      setWordRuns(wordRuns + 1);
      return;
    }
    setPractice(startPractice(lesson, lookAlikes));
    setChosen(null);
    setPhase({ name: 'practice' });
  };

  const finishReading = () => {
    onComplete(lesson.id);
    setPhase({ name: 'done' });
  };

  const beginQuiz = () => {
    setQuiz(startQuiz(lesson.quiz?.questions.length ?? 0));
    setTfChosen(null);
    setPhase({ name: 'quiz' });
  };

  /** After the last page of a reading lesson: its quiz, if it has one. */
  const afterReading = () => (lesson.quiz ? beginQuiz() : finishReading());

  const proceedQuiz = () => {
    if (!quiz || !tfQuestion || tfChosen === null) return;
    const after = answerQuiz(quiz, tfChosen === tfQuestion.answer);
    setQuiz(after);
    setTfChosen(null);
    if (after.queue.length === 0) finishReading();
  };

  const forward = () => {
    if (phase.name === 'intro') {
      if (lesson.kind === 'reading') {
        if (lesson.pages.length > 0) setPhase({ name: 'page', index: 0 });
        else afterReading();
      } else if (lesson.items.length > 0) setPhase({ name: 'teach', index: 0 });
      else beginPractice();
    } else if (phase.name === 'page') {
      if (phase.index + 1 < lesson.pages.length) setPhase({ name: 'page', index: phase.index + 1 });
      else afterReading();
    } else if (phase.name === 'teach') {
      beginCheck(phase.index);
    } else if (phase.name === 'ready') {
      beginPractice();
    }
  };

  const back = () => {
    if (phase.name === 'page') setPhase(phase.index === 0 ? { name: 'intro' } : { name: 'page', index: phase.index - 1 });
    else if (phase.name === 'teach') setPhase(phase.index === 0 ? { name: 'intro' } : { name: 'teach', index: phase.index - 1 });
    else if (phase.name === 'ready') setPhase({ name: 'teach', index: lesson.items.length - 1 });
  };

  /** Ask for the letter (or vowel) just taught, by its name; wrong answers prefer look-alikes. */
  const beginCheck = (index: number) => {
    const item = lesson.items[index];
    setCheckQuestion(ask(lesson, item, 'letter', lookAlikes));
    setChosen(null);
    setPhase({ name: 'check', index });
  };

  /** Right: on to the next letter (or the summary). Wrong: back to the letter's page. */
  const proceedCheck = () => {
    if (phase.name !== 'check' || !checkQuestion || !chosen) return;
    const right = chosen === answerOf(checkQuestion);
    const nextIndex = right ? phase.index + 1 : phase.index;
    setChosen(null);
    setCheckQuestion(null);
    setPhase(nextIndex < lesson.items.length ? { name: 'teach', index: nextIndex } : { name: 'ready' });
  };

  const choose = (id: string) => {
    if (!question || chosen) return;
    setChosen(id);
    if (autoPlay) speaker.speak(question.item.hebrewName);
  };

  const proceed = () => {
    if (!practice || !question || !chosen) return;
    const after = advance(practice, chosen === answerOf(question), lesson, lookAlikes);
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
      if (phase.name === 'words') return; // the word practice handles its own keys
      const go = e.key === 'Enter' || e.key === ' ';
      if (e.key === 's' || e.key === 'S') {
        if (audio && speaker.canPlay(audio)) {
          e.preventDefault();
          speaker.speak(audio);
        }
      } else if (tfQuestion) {
        const n = Number(e.key);
        const value =
          n >= 1 && n <= tfQuestion.options.length
            ? n - 1
            : tfQuestion.trueFalse && e.key === 't'
              ? 0
              : tfQuestion.trueFalse && e.key === 'f'
                ? 1
                : null;
        if (tfChosen === null && value !== null) {
          e.preventDefault();
          setTfChosen(value);
        } else if (tfChosen !== null && go) {
          e.preventDefault();
          proceedQuiz();
        }
      } else if (question) {
        const n = Number(e.key);
        const ids = question.lengths ?? question.options.map((o) => o.id);
        if (!chosen && n >= 1 && n <= ids.length) {
          e.preventDefault();
          choose(ids[n - 1]);
        } else if (chosen && go) {
          e.preventDefault(); // don't also "click" a focused button
          if (phase.name === 'check') proceedCheck();
          else proceed();
        }
      } else if (go && phase.name !== 'done') {
        e.preventDefault();
        forward();
      }
    };
    const swallowSpaceUp = (e: KeyboardEvent) => {
      // The done screen leaves Space to whichever button has focus (see DoneActions).
      if (e.key === ' ' && !isTypingTarget(e.target) && phase.name !== 'done') e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', swallowSpaceUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', swallowSpaceUp);
    };
  });

  const where = `${lesson.sectionTitle} · Lesson ${lesson.number}`;
  const heading = (
    <p className="lesson-kicker">
      {where} · {lesson.title}
    </p>
  );
  // Reading lessons: the intro is page 1, then one page per section of the file.
  const pageCount = lesson.pages.length + 1;
  const lastPageLabel = lesson.quiz ? 'Start the quiz' : 'Finish lesson';
  const startLabel =
    lesson.kind === 'reading'
      ? lesson.pages.length > 0
        ? 'Next page'
        : lastPageLabel
      : lesson.items.length > 0
        ? 'Start the lesson'
        : 'Start practice';

  if (phase.name === 'words') {
    return (
      <WordPracticeSession
        key={phase.run}
        lesson={lesson}
        isDone={isDone}
        carried={record?.missed ?? []}
        round={record?.rounds ?? 0}
        lookAlikes={lookAlikes}
        onFinish={(round) => {
          onRound(lesson.id, round);
          setPhase({ name: 'done' });
        }}
        onExit={onExit}
      />
    );
  }

  if (phase.name === 'intro') {
    return (
      <div className="lesson" data-testid="lesson-intro">
        <p className="lesson-kicker">
          {where}
          {lesson.introHeading && ` · ${lesson.title}`}
        </p>
        <h2>{lesson.introHeading ?? lesson.title}</h2>
        {lesson.kind === 'reading' && pageCount > 1 && <p className="muted small">Page 1 of {pageCount}</p>}
        {lesson.kind === 'words' && <PracticeProgress rounds={record?.rounds ?? 0} completed={completed} />}
        <Markdown copy={lesson.intro} className="prose" />
        {lesson.items.length > 0 && <LetterList items={lesson.items} className="letter-strip" />}
        <div className="row">
          <button type="button" className="primary" onClick={forward}>
            {startLabel} <kbd>Enter</kbd>
          </button>
          {lesson.items.length > 0 && (
            <button type="button" className="secondary" onClick={beginPractice}>
              Skip to practice
            </button>
          )}
          {lesson.kind === 'words' && completed && next && (
            <button type="button" className="secondary" onClick={() => onOpen(next.id)}>
              Next: {next.title}
            </button>
          )}
          {lesson.kind === 'reading' && lesson.pages.length > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={() => {
                // Skipping counts as reading it, so home moves on to the next lesson.
                onComplete(lesson.id);
                onExit();
              }}
            >
              Skip
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase.name === 'page') {
    const page = lesson.pages[phase.index];
    const last = phase.index === lesson.pages.length - 1;
    return (
      <div className="lesson" data-testid="lesson-page">
        {heading}
        <p className="muted small">
          Page {phase.index + 2} of {pageCount}
        </p>
        <h2>{page.section}</h2>
        <Markdown copy={page} className="prose" />
        <div className="row lesson-nav">
          <button type="button" className="secondary" onClick={back}>
            Back
          </button>
          <button type="button" className="primary" onClick={forward}>
            {last ? lastPageLabel : 'Next page'} <kbd>Enter</kbd>
          </button>
        </div>
      </div>
    );
  }

  if (phase.name === 'quiz' && quiz && tfQuestion && lesson.quiz) {
    const answered = tfChosen !== null;
    const right = tfChosen === tfQuestion.answer;
    return (
      <div className="session lesson">
        <div className="session-bar">
          <span className="mode-badge">{lesson.title} · quiz</span>
          <ProgressCount answered={quiz.correct + quiz.missed} left={quiz.queue.length} />
        </div>
        <ProgressBar answered={quiz.correct + quiz.missed} left={quiz.queue.length} />
        {import.meta.env.DEV && (
          <EditOnly>
            <p className="copy-editor-label">All of this lesson's questions (src/content/{lesson.quiz.source.file} › ## Quiz)</p>
            <Markdown copy={lesson.quiz.source} />
          </EditOnly>
        )}
        <div className="card quiz-card tf-card" data-answer={String(tfQuestion.answer)}>
          <Markdown copy={ui(tfQuestion.trueFalse ? 'quiz.true-false-prompt' : 'quiz.choose-prompt')} className="quiz-prompt" />
          <RichText key={quiz.queue[0]} text={tfQuestion.statement} className="tf-statement" />
          <div className="options">
            {tfQuestion.options.map((option, i) => {
              const state = !answered ? '' : i === tfQuestion.answer ? 'right' : i === tfChosen ? 'wrong' : 'dim';
              return (
                <button key={i} type="button" className={`option ${state}`} disabled={answered} onClick={() => setTfChosen(i)}>
                  <kbd>{i + 1}</kbd>
                  <RichText text={option} className="option-text" inline />
                </button>
              );
            })}
          </div>
          {answered && (
            <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
              <p className="feedback-head">{right ? 'Correct' : 'Not quite'}</p>
              {tfQuestion.trueFalse ? (
                <p>It's {tfQuestion.answer === 0 ? 'true' : 'false'}.</p>
              ) : (
                !right && (
                  <p>
                    The answer is <strong><RichText text={tfQuestion.options[tfQuestion.answer]} inline /></strong>.
                  </p>
                )
              )}
              {tfQuestion.explanation && <RichText text={tfQuestion.explanation} className="note" />}
            </div>
          )}
        </div>
        {answered && (
          <div className="actions">
            <button type="button" className="primary wide" onClick={proceedQuiz}>
              Continue <kbd>Enter</kbd>
            </button>
          </div>
        )}
        <p className="keys-hint">
          {tfQuestion.trueFalse ? (
            <>
              <kbd>1</kbd> true · <kbd>2</kbd> false
            </>
          ) : (
            <>
              <kbd>1</kbd>–<kbd>{tfQuestion.options.length}</kbd> answer
            </>
          )}{' '}
          · <kbd>Enter</kbd> continue · <kbd>Esc</kbd> leave
        </p>
      </div>
    );
  }

  if (phase.name === 'check' && question) {
    const right = chosen === answerOf(question);
    const last = phase.index === lesson.items.length - 1;
    return (
      <div className="lesson" data-testid="lesson-check">
        {heading}
        <p className="muted small">
          {itemNoun(lesson)} {phase.index + 1} of {lesson.items.length} · quick check
        </p>
        <QuestionCard key={question.options.map((o) => o.id).join()} question={question} chosen={chosen} onChoose={choose} />
        {chosen && (
          <div className="actions">
            <button type="button" className="primary wide" onClick={proceedCheck}>
              {right ? (last ? `See all the ${itemNoun(lesson, true)}` : `Next ${itemNoun(lesson).toLowerCase()}`) : 'Look at it again'} <kbd>Enter</kbd>
            </button>
          </div>
        )}
        <p className="keys-hint">
          <kbd>1</kbd>–<kbd>4</kbd> answer · <kbd>Enter</kbd> continue · <kbd>Esc</kbd> leave
        </p>
      </div>
    );
  }

  if (phase.name === 'teach') {
    const item = lesson.items[phase.index];
    return (
      <div className="lesson" data-testid="lesson-teach">
        {heading}
        <p className="muted small">
          {itemNoun(lesson)} {phase.index + 1} of {lesson.items.length}
        </p>
        <TeachCard key={item.id} item={item} autoPlay={autoPlay} />
        <div className="row lesson-nav">
          <button type="button" className="secondary" onClick={back}>
            Back
          </button>
          <button type="button" className="primary" onClick={forward}>
            Review <kbd>Enter</kbd>
          </button>
        </div>
        <p className="keys-hint">
          <kbd>Enter</kbd> review · <kbd>S</kbd> hear the name · <kbd>Esc</kbd> leave
        </p>
      </div>
    );
  }

  if (phase.name === 'ready') {
    return (
      <div className="lesson" data-testid="lesson-ready">
        {heading}
        <h2>Your {itemNoun(lesson, true)}</h2>
        <Markdown copy={ui('lesson.letters-hint')} className="muted" />
        <LetterGrid items={lesson.items} />
        <Markdown copy={ui('lesson.practice-intro')} className="prose" />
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

  if (phase.name === 'done' && lesson.kind === 'words') {
    return <RoundDone lesson={lesson} next={next} rounds={record?.rounds ?? 0} completed={completed} onAgain={beginPractice} onOpen={onOpen} onExit={onExit} />;
  }

  if (phase.name === 'done') {
    const reading = lesson.kind === 'reading';
    return (
      <div className="session-done" data-testid="lesson-done">
        <Confetti variant="fall" />
        <h2>Lesson complete</h2>
        <Markdown copy={lesson.complete} className="prose lesson-complete-text" />
        <DoneActions
          next={next}
          again={reading ? 'Repeat lesson' : 'Practice again'}
          onAgain={reading ? () => setPhase({ name: 'intro' }) : beginPractice}
          onOpen={onOpen}
          onExit={onExit}
        />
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
        <ProgressCount answered={practice.correct + practice.missed} left={practice.queue.length} />
      </div>
      <ProgressBar answered={practice.correct + practice.missed} left={practice.queue.length} />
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

/** What a lesson's items are called: "Letter" or "Vowel" (plural: "letters", "vowels"). */
function itemNoun(lesson: Lesson, plural = false): string {
  const vowels = lesson.items.length > 0 && lesson.items.every((i) => i.kind === 'vowel');
  if (plural) return vowels ? 'vowels' : 'letters';
  return vowels ? 'Vowel' : 'Letter';
}

const LENGTH_LABEL: Record<Length, string> = { long: 'Long', short: 'Short', reduced: 'Reduced' };

function TeachCard({ item, autoPlay }: { item: LessonItem; autoPlay: boolean }) {
  useEffect(() => {
    if (autoPlay) speaker.speak(item.hebrewName);
  }, [item, autoPlay]);
  return (
    <div className="card teach-card">
      <div className="card-front teach-name">
        <p className="gloss">{item.name}</p>
        <PlayButton text={item.hebrewName} label={`Say ${item.name}`} />
      </div>
      <div className="teach-front">
        <He className="teach-glyph">{item.id}</He>
      </div>
      <div className="card-back">
        <dl className="details">
          <div>
            <dt>Pronunciation</dt>
            <dd>{item.sound}</dd>
          </div>
          <div>
            <dt>Transliteration</dt>
            <dd>
              {item.vowelTranslit !== undefined ? (
                <>
                  <Translit text={item.vowelTranslit} />{' '}
                  <span className="detail-gloss">
                    (<He className="inline-he">{item.id}</He> is <Translit text={item.translit} />)
                  </span>
                </>
              ) : (
                <Translit text={item.translit} />
              )}
            </dd>
          </div>
          {item.length && (
            <div>
              <dt>Length</dt>
              <dd>{LENGTH_LABEL[item.length]}</dd>
            </div>
          )}
          <div>
            <dt>Hebrew name</dt>
            <dd>
              <SpokenWord text={item.hebrewName} /> <span className="detail-gloss">({item.nameTranslit})</span>
            </dd>
          </div>
        </dl>
        <Markdown copy={item.tip} className="teach-tip" />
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

/** The prompt above a question: what to answer, worded for a letter or a vowel. */
function prompt(question: Question) {
  const vowel = question.item.kind === 'vowel';
  switch (question.direction) {
    case 'name':
      return ui(vowel ? 'quiz.vowel-name-prompt' : 'quiz.name-prompt');
    case 'letter':
      return ui(vowel ? 'quiz.vowel-letter-prompt' : 'quiz.letter-prompt');
    case 'translit':
      return ui(vowel ? 'quiz.vowel-translit-prompt' : 'quiz.translit-prompt');
    case 'length':
      return ui('quiz.length-prompt');
  }
}

function QuestionCard({ question, chosen, onChoose }: { question: Question; chosen: string | null; onChoose: (id: string) => void }) {
  const { item, direction, options } = question;
  const answer = answerOf(question);
  // Each choice: its ID (what's chosen) and how it's shown.
  const choices =
    direction === 'length'
      ? (question.lengths ?? []).map((l) => ({ id: l as string, label: <>{LENGTH_LABEL[l]}</> }))
      : options.map((o) => ({
          id: o.id,
          label: direction === 'name' ? <>{o.name}</> : direction === 'translit' ? <Translit text={o.translit} /> : <He>{o.id}</He>,
        }));
  return (
    <div className="card quiz-card" data-answer={answer} data-direction={direction}>
      <Markdown copy={prompt(question)} className="quiz-prompt" />
      {direction !== 'letter' ? (
        <div className="card-front">
          <He className="quiz-glyph">{item.id}</He>
          {chosen && <PlayButton text={item.hebrewName} />}
        </div>
      ) : (
        <div className="card-front">
          <span className="quiz-name">{item.name}</span>
          <PlayButton text={item.hebrewName} />
        </div>
      )}
      <div className={`options ${direction === 'letter' ? 'options-letters' : ''}`}>
        {choices.map((c, i) => {
          const state = !chosen ? '' : c.id === answer ? 'right' : c.id === chosen ? 'wrong' : 'dim';
          return (
            <button
              key={c.id}
              type="button"
              className={`option ${state}`}
              data-item={c.id}
              disabled={chosen !== null}
              onClick={() => onChoose(c.id)}
            >
              <kbd>{i + 1}</kbd>
              {c.label}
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
  const right = chosen === answerOf(question);
  if (question.direction === 'length') {
    return (
      <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
        <p className="feedback-head">{right ? 'Correct' : 'Not quite'}</p>
        <p>
          <He className="inline-he">{item.id}</He> ({item.name}) is {LENGTH_LABEL[item.length!].toLowerCase()}.
        </p>
        {!right && <Markdown copy={ui('quiz.length-hint')} className="note" />}
      </div>
    );
  }
  const picked = question.options.find((o) => o.id === chosen)!;
  // On a transliteration question, show each one's transliteration too.
  const caption = (o: LessonItem) => (question.direction === 'translit' ? `${o.name}, ${o.translit}` : o.name);
  return (
    <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{right ? 'Correct' : 'Not quite'}</p>
      {right ? (
        <p>
          <He className="inline-he">{item.id}</He> is {item.name}
          {question.direction === 'translit' && <>, written {item.translit}</>}: {item.sound}.
        </p>
      ) : (
        <>
          <div className="compare">
            <figure>
              <He>{item.id}</He>
              <figcaption>{caption(item)}</figcaption>
            </figure>
            <figure className="yours">
              <He>{picked.id}</He>
              <figcaption>{caption(picked)} (your answer)</figcaption>
            </figure>
          </div>
          <Markdown copy={item.tip} className="note" />
        </>
      )}
    </div>
  );
}

/**
 * The end of a words lesson's round. No score: just how many rounds are done.
 * Round ROUNDS_TO_COMPLETE completes the lesson; after that, every round is extra.
 */
function RoundDone({
  lesson,
  next,
  rounds,
  completed,
  onAgain,
  onOpen,
  onExit,
}: {
  lesson: Lesson;
  next?: Lesson;
  rounds: number;
  /** Completed now or before (a lesson finished before it took two rounds counts). */
  completed: boolean;
  onAgain: () => void;
  onOpen: (lessonId: string) => void;
  onExit: () => void;
}) {
  const left = completed ? 0 : ROUNDS_TO_COMPLETE - rounds;
  const justCompleted = rounds === ROUNDS_TO_COMPLETE;
  return (
    <div className="session-done" data-testid="lesson-done" data-rounds={rounds}>
      {left <= 0 && <Confetti variant="fall" />}
      <h2>{justCompleted ? 'Lesson complete' : `Round ${rounds} done`}</h2>
      {left === 1 ? (
        <Markdown copy={ui('practice.round-one-done')} className="prose lesson-complete-text" />
      ) : left > 1 ? (
        <p>{left} more rounds to complete the lesson.</p>
      ) : (
        <>
          {!justCompleted && (
            <p>
              You've done {rounds} round{rounds === 1 ? '' : 's'}.
            </p>
          )}
          <Markdown copy={lesson.complete} className="prose lesson-complete-text" />
        </>
      )}
      <DoneActions
        next={left <= 0 ? next : undefined}
        again={left > 0 ? 'Next round' : 'Practice again'}
        onAgain={onAgain}
        onOpen={onOpen}
        onExit={onExit}
      />
    </div>
  );
}

/**
 * The buttons at the end of a lesson or round, with keys: Enter takes the first
 * (the next lesson if there is one, otherwise going again), R goes again, and
 * Esc goes home (App handles Esc). Tab moves between the buttons as usual, and
 * Enter or Space on a focused button presses that button.
 */
function DoneActions({
  next,
  again,
  onAgain,
  onOpen,
  onExit,
}: {
  /** The lesson to offer next; none, and going again is the main button. */
  next?: Lesson;
  again: string;
  onAgain: () => void;
  onOpen: (lessonId: string) => void;
  onExit: () => void;
}) {
  const primary = next ? () => onOpen(next.id) : onAgain;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A held-down Enter from the last answer shouldn't skip past this screen.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        primary();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onAgain();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <>
      <div className="row">
        {next && (
          <button type="button" className="primary" onClick={primary}>
            Next: {next.title} <kbd>Enter</kbd>
          </button>
        )}
        <button type="button" className={next ? 'secondary' : 'primary'} onClick={onAgain}>
          {again} <kbd>{next ? 'R' : 'Enter'}</kbd>
        </button>
        <button type="button" className="secondary" onClick={onExit}>
          Home <kbd>Esc</kbd>
        </button>
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> {next ? 'next lesson' : again.toLowerCase()}
        {next && (
          <>
            {' '}
            · <kbd>R</kbd> {again.toLowerCase()}
          </>
        )}{' '}
        · <kbd>Esc</kbd> home
      </p>
    </>
  );
}

/** Which question this is, out of all asked so far plus those left (see progressThrough). */
function ProgressCount({ answered, left }: { answered: number; left: number }) {
  const { current, total } = progressThrough(answered, left);
  return (
    <span className="count" data-testid="progress">
      {current} / {total}
    </span>
  );
}

function ProgressBar({ answered, left }: { answered: number; left: number }) {
  return (
    <div className="progress" aria-hidden="true">
      <div style={{ width: `${100 * progressThrough(answered, left).fraction}%` }} />
    </div>
  );
}

/**
 * Above a words lesson's intro, once there's progress: how far along it is.
 * Nothing before the first round.
 */
function PracticeProgress({ rounds, completed }: { rounds: number; completed: boolean }) {
  if (rounds === 0 && !completed) return null;
  return (
    <div className="practice-progress" data-testid="practice-progress">
      <Markdown copy={ui(completed ? 'practice.progress-complete' : 'practice.progress-started')} />
      {completed && rounds > 0 && (
        <p className="muted small">
          {rounds} round{rounds === 1 ? '' : 's'} done
        </p>
      )}
    </div>
  );
}
