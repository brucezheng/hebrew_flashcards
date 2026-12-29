// The review's reading question: a word to type out, as the app's own sight
// reading asks it, once the learner has done that practice (readingFor in store.ts):
//   letters   After Sight Reading Letters: the bare word, by its letters (אור `'vr`)
//   full      After Full Sight Reading: with its vowel marks, in full (אוֹר `or`)
// Both take the words from those lessons' own banks, so an answer is right or
// not just as it is there. What the word means isn't shown: that's asked next.

import { useState } from 'react';
import { speaker } from '../../audio/speaker';
import { He } from '../../components/Hebrew';
import { Question } from '../../components/Question';
import { WordQuestion } from '../../components/SyllableReading';
import { TranslitAnswer } from '../../components/TranslitAnswer';
import { wordFeedback, wordSlip } from '../../components/WordPractice';
import { Markdown } from '../../copy/Markdown';
import { courseLetters, vowels } from '../../data/alphabet';
import { course, LOOK_ALIKES } from '../../data/course';
import { nfc, stripPoints } from '../../engine/hebrew';
import { hasHet } from '../../engine/hetShortcut';
import { buildCourse, lessonsIn, type LessonItem } from '../../engine/lessons';
import { isRight, specialCharacters, wordVowelsNote, type WordItem, type WordLetter } from '../../engine/words';
import { protoCopy } from './copy';
import type { Reading } from './store';
import type { VocabWord } from './words';

/** The lesson each kind of reading takes its words from. */
const BANKS: Record<Reading, string> = { letters: 'transliteration', full: 'full-sight-reading' };

interface Bank {
  words: WordItem[];
  /** Every letter taught by then. */
  items: LessonItem[];
  /** The same, as what an answer can read a letter as. */
  known: WordLetter[];
}

const banks = new Map<Reading, Bank>();
function bankOf(how: Reading): Bank {
  let bank = banks.get(how);
  if (!bank) {
    const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === BANKS[how]);
    if (!lesson) throw new Error(`No lesson ${BANKS[how]}`);
    bank = { words: lesson.words, items: lesson.known, known: lesson.known.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })) };
    banks.set(how, bank);
  }
  return bank;
}

/**
 * A vocab word as its reading question asks it. A word the bank doesn't have
 * just as it is is asked as its verse spells it (`form` in words.ts): Genesis 1
 * only has שָׁמַיִם as הַשָּׁמַיִם, for one.
 */
export function readingItem(word: VocabWord & { form?: string }, how: Reading): WordItem {
  const texts = [word.hebrew, word.form].filter((t): t is string => !!t).map((t) => nfc(how === 'letters' ? stripPoints(t) : t));
  const item = texts.map((text) => bankOf(how).words.find((w) => nfc(w.word) === text)).find(Boolean);
  if (!item) throw new Error(`${texts[0]} isn't one of the words of ${BANKS[how]}`);
  return { ...item, gloss: undefined };
}

interface Props {
  word: VocabWord & { form?: string };
  how: Reading;
  autoPlay: boolean;
  /** Continue, after an answer. */
  onDone: (right: boolean) => void;
}

/** Esc leaves from anywhere in the prototype (VocabApp), so the box has nothing of its own to do for it. */
const leave = () => {};

export function ReadWord({ word, how, autoPlay, onDone }: Props) {
  const [item] = useState(() => readingItem(word, how));
  const bank = bankOf(how);
  const { words, known } = bank;
  if (how === 'full') return <WordQuestion item={item} words={words} known={known} lookAlikes={LOOK_ALIKES} full onDone={onDone} onExit={leave} />;
  return <ReadLetters word={word} item={item} bank={bank} autoPlay={autoPlay} onDone={onDone} />;
}

/** A word by its letters, as Sight Reading Words asks it, but on its own: a missed letter isn't asked again after it. */
function ReadLetters({ word, item, bank, autoPlay, onDone }: { word: VocabWord; item: WordItem; bank: Bank; autoPlay: boolean; onDone: (right: boolean) => void }) {
  const { words, items, known } = bank;
  /** The answer as submitted, or '' for "I don't know"; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  const right = answer !== null && isRight(item, answer);

  // Heard once it's read, not before.
  const show = (typed: string) => {
    setAnswer(typed);
    if (autoPlay) speaker.speak(word.hebrew);
  };

  return (
    <Question prompt={<Markdown copy={protoCopy('vocab', 'ask-letters')} className="question-prompt" />} data-answer={item.translit}>
      <div className="card-front">
        <He className="quiz-word">{item.word}</He>
      </div>
      <TranslitAnswer
        answer={answer}
        right={right}
        specials={specialCharacters(words)}
        het={hasHet(item.translit)}
        sendBack={(typed) => wordSlip({ item, typed, known: items, vowelsNote: wordVowelsNote(words) })}
        onAnswer={show}
        onGiveUp={() => show('')}
        onContinue={() => {
          speaker.stop();
          onDone(right);
        }}
        onExit={leave}
        feedback={answer === null ? undefined : wordFeedback({ item, answer, gaveUp: answer === '', known, lookAlikes: LOOK_ALIKES })}
      />
    </Question>
  );
}
