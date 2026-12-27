// The review's reading question: a word to type out, as the app's own sight
// reading asks it, once the learner has done that practice (readingFor in store.ts):
//   letters   After Sight Reading Letters: the bare word, by its letters (אור `'vr`)
//   full      After Full Sight Reading: with its vowel marks, in full (אוֹר `or`)
// Both take the words from those lessons' own banks, so an answer is right or
// not just as it is there. What the word means isn't shown: that's asked next.

import { useState } from 'react';
import { speaker } from '../../audio/speaker';
import { He } from '../../components/Hebrew';
import { WordQuestion } from '../../components/SyllableReading';
import { TranslitAnswer } from '../../components/TranslitAnswer';
import { WordFeedback } from '../../components/WordPractice';
import { ui } from '../../copy/content';
import { Markdown } from '../../copy/Markdown';
import { courseLetters, vowels } from '../../data/alphabet';
import { course, LOOK_ALIKES } from '../../data/course';
import { nfc, stripPoints } from '../../engine/hebrew';
import { hasHet } from '../../engine/hetShortcut';
import { buildCourse, lessonsIn } from '../../engine/lessons';
import { findMixUp, findShapeReadings, isReadLeftToRight, isRight, isRightWithVowels, specialCharacters, wordVowelsNote, type WordItem, type WordLetter } from '../../engine/words';
import { protoCopy } from './copy';
import type { Reading } from './store';
import type { VocabWord } from './words';

/** The lesson each kind of reading takes its words from. */
const BANKS: Record<Reading, string> = { letters: 'transliteration', full: 'full-sight-reading' };

interface Bank {
  words: WordItem[];
  /** Every letter an answer can read a letter as. */
  known: WordLetter[];
}

const banks = new Map<Reading, Bank>();
function bankOf(how: Reading): Bank {
  let bank = banks.get(how);
  if (!bank) {
    const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === BANKS[how]);
    if (!lesson) throw new Error(`No lesson ${BANKS[how]}`);
    bank = { words: lesson.words, known: lesson.known.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })) };
    banks.set(how, bank);
  }
  return bank;
}

/** A vocab word as its reading question asks it. */
export function readingItem(word: VocabWord, how: Reading): WordItem {
  const text = nfc(how === 'letters' ? stripPoints(word.hebrew) : word.hebrew);
  const item = bankOf(how).words.find((w) => nfc(w.word) === text);
  if (!item) throw new Error(`${text} isn't one of the words of ${BANKS[how]}`);
  return { ...item, gloss: undefined };
}

interface Props {
  word: VocabWord;
  how: Reading;
  autoPlay: boolean;
  /** Continue, after an answer. */
  onDone: (right: boolean) => void;
}

/** Esc leaves from anywhere in the prototype (VocabApp), so the box has nothing of its own to do for it. */
const leave = () => {};

export function ReadWord({ word, how, autoPlay, onDone }: Props) {
  const [item] = useState(() => readingItem(word, how));
  const { words, known } = bankOf(how);
  if (how === 'full') return <WordQuestion item={item} words={words} known={known} lookAlikes={LOOK_ALIKES} full onDone={onDone} onExit={leave} />;
  return <ReadLetters word={word} item={item} words={words} known={known} autoPlay={autoPlay} onDone={onDone} />;
}

/** A word by its letters, as Sight Reading Words asks it, but on its own: a missed letter isn't asked again after it. */
function ReadLetters({ word, item, words, known, autoPlay, onDone }: { word: VocabWord; item: WordItem; words: WordItem[]; known: WordLetter[]; autoPlay: boolean; onDone: (right: boolean) => void }) {
  /** The answer as submitted, or '' for "I don't know"; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  const answered = answer !== null;
  const gaveUp = answer === '';
  const right = answered && isRight(item, answer);
  const missed = answered && !right && !gaveUp;
  const mixUp = missed ? findMixUp(item, answer, known, LOOK_ALIKES) : null;
  const shapes = missed && !mixUp ? findShapeReadings(item, answer) : null;

  // Heard once it's read, not before.
  const show = (typed: string) => {
    setAnswer(typed);
    if (autoPlay) speaker.speak(word.hebrew);
  };

  /** The word read right but the task misread: say so, and they try again. */
  const sendBack = (typed: string) => {
    if (isRight(item, typed)) return null;
    if (isRightWithVowels(item, typed)) return <Markdown copy={ui(wordVowelsNote(words))} />;
    if (isReadLeftToRight(item, typed)) return <Markdown copy={ui('quiz.word-reversed')} />;
    return null;
  };

  return (
    <>
      <div className="card quiz-card word-card" data-answer={item.translit}>
        <Markdown copy={protoCopy('vocab', 'ask-letters')} className="quiz-prompt" />
        <div className="card-front">
          <He className="quiz-word">{item.word}</He>
        </div>
        <TranslitAnswer
          answer={answer}
          right={right}
          specials={specialCharacters(words)}
          het={hasHet(item.translit)}
          sendBack={sendBack}
          onAnswer={show}
          onGiveUp={() => show('')}
          onContinue={() => {
            speaker.stop();
            onDone(right);
          }}
          onExit={leave}
        />
        {answered && (
          <WordFeedback item={item} answer={answer} readable={known} right={right} gaveUp={gaveUp} letterOnly={false} mixUp={mixUp} slip={null} furtive={null} shapes={!!shapes} />
        )}
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </>
  );
}
