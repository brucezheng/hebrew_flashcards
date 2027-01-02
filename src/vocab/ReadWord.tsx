// A word to type out, as the app's own sight reading asks it, once the learner
// has done that practice. A review asks it the first way or the last
// (readingFor in store.ts), and the verse of the day any of the four (verseAskFor):
//   letters    The bare word, by its letters (אור `'vr`)
//   variants   With the marks of its letter variants (אוֹר `'or`)
//   vowels     With its vowel marks, as Sight Reading Vowels shows it (אוֹר `or`)
//   full       With every mark, in full, as Full Sight Reading does
// All take the words from those lessons' own banks, so an answer is right or
// not just as it is there. What the word means isn't shown: that comes after.
//
// The verse of the day's also gives one more try after a miss (`retry`), with
// a hint, before it shows the answer. A review shows it straight away.

import { useState, type ReactNode } from 'react';
import { speaker } from '../audio/speaker';
import { He } from '../components/Hebrew';
import { Question } from '../components/Question';
import { readAnswer, WordQuestion } from '../components/SyllableReading';
import { TranslitAnswer } from '../components/TranslitAnswer';
import { wordFeedback, wordSlip } from '../components/WordPractice';
import { Markdown, RichText } from '../copy/Markdown';
import { findCopy } from '../copy/content';
import { courseLetters, vowels } from '../data/alphabet';
import { course, LOOK_ALIKES } from '../data/course';
import { isMark, nfc, stripPoints } from '../engine/hebrew';
import { hasHet } from '../engine/hetShortcut';
import { buildCourse, lessonsIn, type LessonItem } from '../engine/lessons';
import { findPointedMixUp } from '../engine/pointedWords';
import { splitWord } from '../engine/syllables';
import { findMixUp, isRight, letterClusters, lookAlikeKey, readLetters, specialCharacters, wordVowelsNote, type WordItem, type WordLetter } from '../engine/words';
import { vocabCopy } from './copy';
import type { VerseAsk } from './store';
import type { VocabWord } from './words';

/** The lesson each kind of reading takes its words from. Vowels are from the second of its two practices, which has the first one's words and the exceptions. */
const BANKS: Record<VerseAsk, string> = { letters: 'transliteration', variants: 'sight-reading-variants', vowels: 'sight-reading-vowels-2', full: 'full-sight-reading' };

interface Bank {
  words: WordItem[];
  /** Every letter taught by then. */
  items: LessonItem[];
  /** The same, as what an answer can read a letter as. */
  known: WordLetter[];
}

const banks = new Map<VerseAsk, Bank>();
function bankOf(how: VerseAsk): Bank {
  let bank = banks.get(how);
  if (!bank) {
    const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === BANKS[how]);
    if (!lesson) throw new Error(`No lesson ${BANKS[how]}`);
    bank = { words: lesson.words, items: lesson.known, known: lesson.known.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })) };
    banks.set(how, bank);
  }
  return bank;
}

/** A letter's marks, in order: none for a bare letter. */
const marksOf = (cluster: string) => Array.from(cluster.normalize('NFD')).filter(isMark);

/**
 * How many marks a bank's word shares with the whole word, when it's that word
 * with some of its marks left out (שׁמים for שָׁמַיִם); -1 when it isn't.
 */
function marksKept(written: string, whole: string): number {
  if (stripPoints(written) !== stripPoints(whole)) return -1;
  const all = letterClusters(nfc(whole)).map(marksOf);
  const kept = letterClusters(nfc(written)).map(marksOf);
  return kept.every((marks, i) => marks.every((m) => all[i].includes(m))) ? kept.flat().length : -1;
}

/**
 * A vocab word as its reading question asks it. A word the bank doesn't have
 * just as it is is asked as its verse spells it (`form` in words.ts): Genesis 1
 * only has שָׁמַיִם as הַשָּׁמַיִם, for one.
 */
export function readingItem(word: VocabWord & { form?: string }, how: VerseAsk): WordItem {
  const texts = [word.hebrew, word.form].filter((t): t is string => !!t).map((t) => nfc(how === 'letters' ? stripPoints(t) : t));
  /** In full it has every mark. In the practices before, only the marks they teach, so it's the closest. */
  const find = (text: string) => {
    const { words } = bankOf(how);
    if (how === 'letters' || how === 'full') return words.find((w) => nfc(w.word) === text);
    return words
      .map((w) => ({ w, kept: marksKept(w.word, text) }))
      .filter(({ kept }) => kept >= 0)
      .sort((a, b) => b.kept - a.kept)[0]?.w;
  };
  const item = texts.map(find).find(Boolean);
  if (!item) throw new Error(`${texts[0]} isn't one of the words of ${BANKS[how]}`);
  return { ...item, gloss: undefined };
}

const vocab = (key: string) => vocabCopy('vocab', key);

/** Whether an answer is right, as the practice it's from takes it: in full, a doubled letter is typed twice. */
const inFull = (item: WordItem, typed: string) => readAnswer({ item, word: item.pointed?.divine ? null : splitWord(item), answer: typed, full: true });
const isRead = (item: WordItem, how: VerseAsk, typed: string) => (how === 'full' ? inFull(item, typed).right : isRight(item, typed));

/**
 * What to say about a first miss, with one more try to come: what to look at
 * again, without giving the answer. One letter off is a near miss, which says which,
 * and, when it was read as its look-alike, how to tell the two apart.
 */
export function retryHint(item: WordItem, how: VerseAsk, typed: string): ReactNode {
  const { known } = bankOf(how);
  // In full, a doubled letter typed once has every sound right.
  if (how === 'full' && inFull(item, typed).whole?.misses.length) return <Markdown copy={vocab('retry-doubled')} />;
  const off = item.pointed?.divine ? [] : readLetters(item, typed, known).filter((r) => !r.right);
  if (off.length === 1 && item.letters.length > 1) {
    const mixUp = (item.pointed ? findPointedMixUp : findMixUp)(item, typed, known, LOOK_ALIKES);
    const tell = mixUp && findCopy('look-alikes.md', lookAlikeKey(mixUp.letter.letter, mixUp.readAs.letter));
    return (
      <>
        <RichText text={vocab('retry-near').text.replaceAll('{letter}', off[0].letter.letter)} />
        {tell && <Markdown copy={tell} />}
      </>
    );
  }
  const marked = Array.from(item.word.normalize('NFD')).some(isMark);
  return <Markdown copy={vocab(how === 'vowels' || how === 'full' ? 'retry-vowels' : marked ? 'retry-variants' : 'retry-letters')} />;
}

interface Props {
  word: VocabWord & { form?: string };
  how: VerseAsk;
  /** Whether the word is said once it's answered. Full Sight Reading's own question goes by its own setting for that (wordAutoPlay.ts). */
  autoPlay: boolean;
  /** One more try after a first miss, with a hint. */
  retry?: boolean;
  /** A first miss, with its hint showing. */
  onRetry?: () => void;
  /** It's answered, and its feedback is showing. */
  onAnswer?: () => void;
  /** Continue, after an answer. */
  onDone: (right: boolean) => void;
}

/** Esc leaves from anywhere in the app (App.tsx), so the box has nothing of its own to do for it. */
const leave = () => {};

export function ReadWord({ word, how, autoPlay, retry = false, onRetry, onAnswer, onDone }: Props) {
  const [item] = useState(() => readingItem(word, how));
  const bank = bankOf(how);
  const { words, known } = bank;
  const tryAgain = !retry
    ? undefined
    : (typed: string) => {
        if (isRead(item, how, typed)) return null;
        onRetry?.();
        return retryHint(item, how, typed);
      };
  if (how === 'full') return <WordQuestion item={item} words={words} known={known} lookAlikes={LOOK_ALIKES} full tryAgain={tryAgain} onAnswer={onAnswer} onDone={onDone} onExit={leave} />;
  return <ReadLetters word={word} item={item} bank={bank} how={how} autoPlay={autoPlay} tryAgain={tryAgain} onAnswer={onAnswer} onDone={onDone} />;
}

/** The prompt over each, but for Full Sight Reading's, which is its own. A word with no marks on it is just its letters. */
function askOf(item: WordItem, how: VerseAsk): string {
  if (how === 'vowels') return 'ask-vowels';
  return how === 'variants' && Array.from(item.word.normalize('NFD')).some(isMark) ? 'ask-variants' : 'ask-letters';
}

interface LettersProps extends Omit<Props, 'retry' | 'onRetry'> {
  item: WordItem;
  bank: Bank;
  tryAgain?: (typed: string) => ReactNode | null;
}

/** A word as Sight Reading Words asks it, and the two practices after it, but on its own: a missed letter isn't asked again after it. */
function ReadLetters({ word, item, bank, how, autoPlay, tryAgain, onAnswer, onDone }: LettersProps) {
  const { words, items, known } = bank;
  /** The answer as submitted, or '' for "I don't know"; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  const right = answer !== null && isRight(item, answer);

  // Heard once it's read, not before.
  const show = (typed: string) => {
    setAnswer(typed);
    onAnswer?.();
    if (autoPlay) speaker.speak(word.hebrew);
  };

  return (
    <Question prompt={<Markdown copy={vocab(askOf(item, how))} className="question-prompt" />} data-answer={item.translit}>
      <div className="card-front">
        <He className="quiz-word">{item.word}</He>
      </div>
      <TranslitAnswer
        answer={answer}
        right={right}
        specials={specialCharacters(words)}
        het={hasHet(item.translit)}
        sendBack={(typed) => wordSlip({ item, typed, known: items, vowelsNote: wordVowelsNote(words) })}
        tryAgain={tryAgain}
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
