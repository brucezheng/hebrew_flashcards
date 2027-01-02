// Sight Reading Syllables: type a word's transliteration a syllable at a time,
// with a hyphen between syllables (src/engine/syllableReading.ts). It goes like
// Sight Reading (WordPractice.tsx): the same rounds, box and buttons, and a
// missed word quietly comes back a few words later.
//
// After every answer, right or not, the word plays, and each syllable lights up
// as it's said. Auto-play, beside Replay, turns that off (src/audio/wordAutoPlay.ts);
// Replay still plays it.
//
// What an answer got wrong is a row each in the sheet (FeedbackSheet in
// Question.tsx), all laid out like a look-alike's: the letter and how it reads,
// then the right reading and the one typed side by side, and why. Its sounds
// come first (findMisses), and where it's split once they're right.
//
// Full Sight Reading (`full`) goes the same way, but each word is typed whole, with
// no hyphens (readWhole): there's no split to get right, only each doubled letter
// typed twice. An answer with hyphens anyway (isSplitUp) is read a syllable at a time
// after all, so they all have to be in the right places. Its words take in the exceptions too: a furtive Patah, and the divine
// name, which isn't read by its letters, so it has no syllables to show.

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isWordAutoPlayOn, setWordAutoPlay } from '../audio/wordAutoPlay';
import { speaker } from '../audio/speaker';
import { syllableAt } from '../audio/syllableTimes';
import { useSpeaker } from '../audio/useSpeaker';
import { findCopy, ui } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { hasHet } from '../engine/hetShortcut';
import { nfc } from '../engine/hebrew';
import { progressThrough, RETRY_GAP, type LessonItem } from '../engine/lessons';
import { findFurtiveSwap, isDivineNameSpelledOut } from '../engine/pointedWords';
import {
  findMisses,
  findUndoubled,
  isSplitUp,
  isUnsplit,
  isVowelless,
  markSyllables,
  readSplit,
  readWhole,
  syllablesOff,
  typedSpan,
  typedSyllables,
  withFullDoubles,
  withoutHyphens,
  type Miss,
  type Misses,
  type Span,
  type SplitReading,
  type WholeReading,
} from '../engine/syllableReading';
import { isHardened, shevaReason, splitTranslit, splitWord, syllablesIn, type SplitNote, type SplitPart, type SplitWord } from '../engine/syllables';
import { answerWord, isRoundOver, readingsOf, specialCharacters, type PointedPart, type WordItem, type WordLetter, type WordPractice } from '../engine/words';
import { shevaWhy } from './DoubledOrNot';
import { He, SpeakerIcon } from './Hebrew';
import { LetterRows, WordLetterRow } from './LetterRows';
import { CompareTiles, Question, QuestionRun, type Feedback } from './Question';
import { isTypingTarget } from './keys';
import { noteText, splitRules, SyllableRow } from './SyllableSplit';
import { feedbackHead, TranslitAnswer } from './TranslitAnswer';
import { FormsFigure, VowelCompare } from './VowelCompare';
import { Switch } from './VowelMarks';
import { DivineNameNote, DivineNameSlip, FurtiveNote, LookAlikeWhy, SlipNote, VowelSlipNote } from './WordPractice';

/** How to split a word, in the note for one typed in one piece: never the word being asked. */
const EXAMPLES = [
  { word: nfc('הָאָרֶץ'), text: "הָאָרֶץ `ha-'a-rets`" },
  { word: nfc('בְּרֵאשִׁית'), text: 'בְּרֵאשִׁית `be-re-shit`' },
];

interface Props {
  title: string;
  /** The round's words, as it starts. Read once. */
  start: () => WordPractice;
  /** Every word the practice can ask, for the buttons under the box. */
  words: WordItem[];
  /** Every letter an answer can read a letter as. */
  known: LessonItem[];
  /** Groups of letters that are easy to misread for each other. */
  lookAlikes: string[][];
  /** Full Sight Reading: each word typed whole, with no hyphens, rather than a syllable at a time. */
  full?: boolean;
  onFinish: (result: WordPractice) => void;
  onExit: () => void;
}

export function SyllableReadingSession({ title, start, words, known: knownItems, lookAlikes, full = false, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(start);
  const known = useMemo(() => knownItems.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })), [knownItems]);
  return (
    <QuestionRun label={title} progress={progressThrough(practice.answered, practice.words.length - practice.answered)}>
      <WordQuestion
        key={practice.answered}
        item={practice.words[practice.answered]}
        words={words}
        known={known}
        lookAlikes={lookAlikes}
        full={full}
        onDone={(right, readMs) => {
          const after = answerWord(practice, right, RETRY_GAP, readMs);
          if (isRoundOver(after)) return onFinish(after);
          setPractice(after);
        }}
        onExit={onExit}
      />
    </QuestionRun>
  );
}

/**
 * One word to read: the word, the answer box, the feedback and the keys under
 * it. Reading Practice asks a missed word again with this too (`full`), so it
 * looks and works just as it does in Full Sight Reading. Give each question
 * its own `key`.
 */
export function WordQuestion({
  item,
  words,
  known,
  lookAlikes,
  full,
  alsoRight,
  tryAgain,
  onAnswer,
  onDone,
  onExit,
}: {
  item: WordItem;
  /** Every word the practice can ask, for the buttons under the box. */
  words: WordItem[];
  known: WordLetter[];
  lookAlikes: string[][];
  full: boolean;
  /** Takes an answer Full Sight Reading wouldn't: Reading Practice takes a word here however its line would have. */
  alsoRight?: (item: WordItem, answer: string) => boolean;
  /** What to say about a first miss that gets another try (TranslitAnswer). */
  tryAgain?: (typed: string) => ReactNode | null;
  /** It's answered, and its feedback is showing. */
  onAnswer?: () => void;
  /** Continue, after an answer: whether it was right, and how long the word took to read (not after "I don't know"). */
  onDone: (right: boolean, readMs: number | undefined) => void;
  onExit: () => void;
}) {
  /** The answer as submitted; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  /** Answered with "I don't know". */
  const [gaveUp, setGaveUp] = useState(false);
  /** The syllable being said, while the word plays. */
  const [saying, setSaying] = useState<number | null>(null);
  const [autoPlay, setAutoPlay] = useState(isWordAutoPlayOn);
  const shownAt = useRef(performance.now());
  const [readMs, setReadMs] = useState(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);
  const specials = useMemo(() => [...specialCharacters(words), ...(full ? [] : [{ char: '-' }])], [words, full]);
  // The divine name isn't read by its letters, so it has no syllables (only in Full Sight Reading).
  const word = useMemo(() => (item.pointed?.divine ? null : splitWord(item)), [item]);
  const answered = answer !== null;
  const reading = answered ? readAnswer({ item, word, answer, gaveUp, full, alsoRight }) : null;
  const right = !!reading?.right;

  const play = () => speaker.speakTimed(item.word, (seconds) => setSaying(seconds === null ? null : syllableAt(item.word, seconds)));
  const toggleAutoPlay = () => {
    if (autoPlay) speaker.stop();
    setWordAutoPlay(!autoPlay);
    setAutoPlay(!autoPlay);
  };
  /** Shows the feedback and says the word: right here, in the key press or tap, as some browsers only play sound from one. */
  const show = (typed: string) => {
    setAnswer(typed);
    onAnswer?.();
    if (autoPlay) play();
  };

  const proceed = () => {
    if (!answered) return;
    speaker.stop();
    onDone(right, gaveUp ? undefined : readMs);
  };

  // Once answered, S plays the word again and M turns auto-play on or off. The answer box still has focus, but takes no more typing.
  useEffect(() => {
    if (!answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (isTypingTarget(e.target) && !(e.target as HTMLInputElement).readOnly) return;
      const key = e.key.toLowerCase();
      if (key !== 's' && key !== 'm') return;
      e.preventDefault();
      if (key === 'm') toggleAutoPlay();
      else if (speaker.canPlay(item.word)) play();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const wordNote = findCopy('word-notes.md', item.word);
  return (
    <Question
      prompt={<Markdown copy={ui(full ? 'full.prompt' : 'by-syllable.prompt')} className="question-prompt" />}
      className="syllable-reading"
      data-answer={word ? (full ? word.translit : splitTranslit(word)) : item.translit}
      data-question="word"
    >
      {/* Until it's read right, a word with a meaning keeps its room on a wide screen, so the box and its button don't move when it shows. */}
      <div className={`card-front ${item.gloss && !right ? 'meaning-to-come' : ''}`}>
        <He className="quiz-word">{item.word}</He>
        {right && item.gloss && (
          <div className="card-meaning" data-testid="word-meaning" lang="en" aria-hidden="true">
            <p>{item.gloss}</p>
            {wordNote && <Markdown copy={wordNote} className="card-meaning-note" />}
          </div>
        )}
      </div>
      <TranslitAnswer
        answer={answer}
        right={right}
        specials={specials}
        het={hasHet(item.translit)}
        sendBack={(typed) => syllableSlip({ item, word, typed, full })}
        tryAgain={tryAgain}
        onAnswer={(typed) => {
          setReadMs(performance.now() - shownAt.current);
          show(typed);
        }}
        onGiveUp={() => {
          setGaveUp(true);
          show('');
        }}
        onContinue={proceed}
        onExit={onExit}
        feedback={
          reading
            ? syllableFeedback({ item, word, reading, gaveUp, known, lookAlikes, saying, children: <SoundButtons text={item.word} autoPlay={autoPlay} onReplay={play} onToggle={toggleAutoPlay} /> })
            : undefined
        }
      />
    </Question>
  );
}

/** Above the intro's Start button: the same Auto-play as under each word, to turn off before anything plays. */
export function AutoPlayCard() {
  const [on, setOn] = useState(isWordAutoPlayOn);
  return (
    <div className="auto-play-card" data-testid="auto-play-card">
      <span className={`auto-play-card-icon ${on ? 'on' : ''}`}>{on ? <SpeakerIcon /> : <SpeakerOffIcon />}</span>
      <Markdown copy={ui(on ? 'by-syllable.auto-play-card-on' : 'by-syllable.auto-play-card-off')} />
      <Switch
        on={on}
        label={ui('by-syllable.auto-play').text.trim()}
        onChange={(next) => {
          setWordAutoPlay(next);
          setOn(next);
        }}
      />
    </div>
  );
}

/** Under the syllables: play the word again, and whether it plays by itself after an answer. */
function SoundButtons({ text, autoPlay, onReplay, onToggle }: { text: string; autoPlay: boolean; onReplay: () => void; onToggle: () => void }) {
  const playable = useSpeaker().canPlay(text);
  // Keep focus in the answer box, so Enter still continues.
  const keepFocus = (e: { preventDefault: () => void }) => e.preventDefault();
  return (
    <div className="word-sound">
      <button type="button" className="sr-replay" data-testid="word-replay" disabled={!playable} onMouseDown={keepFocus} onClick={onReplay}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {ui('by-syllable.replay').text.trim()}
      </button>
      <button type="button" className={`sr-replay word-auto-play ${autoPlay ? 'on' : ''}`} data-testid="word-auto-play" onMouseDown={keepFocus} onClick={onToggle}>
        {autoPlay ? <SpeakerIcon /> : <SpeakerOffIcon />}
        {ui(autoPlay ? 'by-syllable.auto-play-on' : 'by-syllable.auto-play-off').text.trim()}
      </button>
    </div>
  );
}

export const SpeakerOffIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
    <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** How many letters off get their whole explanation, with what each was read as beside it: more than this is too much to read. */
const EXPLAINED = 2;

/** The Hebrew read right but the task misread: why, so they try again; null to check it. */
export function syllableSlip({ item, word, typed, full = false }: { item: WordItem; word: SplitWord | null; typed: string; full?: boolean }): ReactNode | null {
  // God's name read by its letters (`yehvah`): it's read as another word, which is knowing the custom.
  if (isDivineNameSpelledOut(item, withoutHyphens(typed))) return <DivineNameSlip item={item} />;
  if (!word) return null;
  if (!full && isUnsplit(item, word, withFullDoubles(word, typed))) {
    const example = EXAMPLES.find((e) => e.word !== item.word)!.text;
    return (
      <div data-testid="word-unsplit">
        <RichText text={ui('by-syllable.unsplit').text.replaceAll('{example}', example)} />
      </div>
    );
  }
  return isVowelless(item, word, typed) ? <SlipNote copy="quiz.word-letters-only" testId="word-letters-only" /> : null;
}

/** An answer, as it's read: a syllable at a time, or as a whole word. */
interface AnswerReading {
  /** The answer: one that's right some other way is read as the word's own spelling. */
  read: string;
  right: boolean;
  /** How it splits the word, when its sounds are right. */
  split: SplitReading | null;
  /** Read as a whole word (Full Sight Reading, with no hyphens): how it reads, when its sounds are right (null when they aren't). */
  whole?: WholeReading | null;
}

/** Reads an answer. `word` is null for the divine name, which has no syllables. */
export function readAnswer({
  item,
  word,
  answer,
  gaveUp = false,
  full = false,
  alsoRight,
}: {
  item: WordItem;
  word: SplitWord | null;
  answer: string;
  gaveUp?: boolean;
  full?: boolean;
  /** Takes an answer Full Sight Reading wouldn't. */
  alsoRight?: (item: WordItem, answer: string) => boolean;
}): AnswerReading {
  const read = word ? (alsoRight?.(item, answer) ? word.translit : withFullDoubles(word, answer)) : answer;
  // Read as a whole word, not a syllable at a time: in Full Sight Reading, unless it was typed with hyphens.
  if (full && !isSplitUp(word, read)) {
    const whole = gaveUp ? null : readWhole(item, word, read);
    return { read, right: !!whole?.right, split: null, whole };
  }
  const split = gaveUp || !word ? null : readSplit(item, word, read);
  return { read, right: !!split?.right, split };
}

interface SyllableAnswered {
  item: WordItem;
  /** Null for the divine name, which has no syllables. */
  word: SplitWord | null;
  reading: AnswerReading;
  gaveUp?: boolean;
  known: WordLetter[];
  lookAlikes: string[][];
  /** The syllable being said, while the word plays. */
  saying?: number | null;
  /** The sound buttons, under the syllables. */
  children?: ReactNode;
}

/** Everything said about an answer: what its sheet (FeedbackSheet) shows. */
export function syllableFeedback(answered: SyllableAnswered): Feedback {
  const { item, word, reading, gaveUp = false, known, lookAlikes } = answered;
  const { read, right, split, whole } = reading;
  const full = whole !== undefined;
  /** Every sound right: what's left is the split, or a doubled letter typed once. */
  const soundsRight = full ? !!whole : !!split;
  // A furtive Patah read after its letter (`ruẖa` for רוּחַ): a near miss, with its own note.
  const furtive = !gaveUp && !soundsRight && word ? findFurtiveSwap(item, withoutHyphens(read)) : null;
  // Read whole, the answer has no syllables to line it up by.
  const found = !gaveUp && !soundsRight && !furtive && word ? findMisses(item, word, full ? withoutHyphens(read) : read, known, lookAlikes) : null;
  return {
    result: right ? 'right' : gaveUp ? 'shown' : 'missed',
    head: gaveUp ? "Here's how it reads" : feedbackHead(right, soundsRight || !!found?.near || !!furtive),
    children: <SyllablesExplained {...answered} furtive={furtive} found={found} />,
  };
}

/** How the word reads, its syllables (lighting up as they're said), the sound buttons (`children`), then a row for each thing that was off and why. */
function SyllablesExplained({ item, word, reading, gaveUp = false, saying = null, children, furtive, found }: SyllableAnswered & { furtive: PointedPart | null; found: Misses | null }) {
  const { read: answer, right, split, whole } = reading;
  const full = whole !== undefined;
  const asTyped = full ? withoutHyphens(answer) : answer;
  const misses = found?.misses ?? (whole ? whole.misses : split && !right && word ? findUndoubled(word, split, answer) : []);
  /** The splits that are off for any reason but a doubled letter, which has its own row. */
  const elsewhere = split && !right ? split.notes.filter((n) => n.kind !== 'beside-doubled' && n.kind !== 'missing-doubled') : [];
  // As it was typed when it's right: the Yod of `e-lo-hiym` can be there or not.
  const typed = typedSyllables(answer);
  const syllables = word ? syllablesIn(word).map((s, i) => (right && !full ? { ...s, translit: typed[i] } : s)) : [];
  const furtiveAt = furtive ? item.pointed!.parts.indexOf(furtive) : -1;
  /** The letters that are off, for marking their syllables: a furtive Patah's too, though it isn't one of the misses. */
  const off: Miss[] = furtive ? [{ at: furtiveAt, kind: 'other' }] : misses;
  const marks = !word || right || gaveUp ? null : (markSyllables(item, word, asTyped) ?? syllablesOff(word, off).map((off) => (off ? '' : undefined)));
  const reads = !word ? item.translit : full ? (right ? asTyped : word.translit) : syllables.map((s) => s.translit).join('-');

  const rules = gaveUp && word ? splitRules(word) : [];
  // Each letter once, however many times it's in the word.
  const rows = misses.filter((m, i) => misses.findIndex((o) => o.kind === m.kind && item.letters[o.at].letter === item.letters[m.at].letter) === i);
  const brief = rows.length > EXPLAINED;
  return (
    <>
      <p className="word-answer">
        <He className="inline-he">{item.word}</He> is <strong className="word-translit">{reads}</strong>
      </p>
      {/* The meaning shows under the word, outside this status region: said here too, so screen readers announce it. */}
      {right && item.gloss && (
        <div className="visually-hidden" lang="en">
          <Markdown copy={ui('quiz.word-meaning-lead')} />
          <p>{item.gloss}</p>
        </div>
      )}
      {word && <SyllableRow plain syllables={syllables} saying={saying} marks={marks} />}
      {children}
      {!word && !right && <DivineNameNote item={item} />}
      {rules.map((text) => (
        <RichText key={text} text={text} className="split-note" />
      ))}
      {furtive && (
        <LetterRows>
          <WordLetterRow letter={item.letters[furtiveAt]}>
            <FurtiveNote item={item} part={furtive} />
          </WordLetterRow>
        </LetterRows>
      )}
      {rows.length > 0 && (
        <LetterRows>
          {rows.map((miss) => (
            <WordLetterRow key={`${miss.kind} ${miss.at}`} letter={asSaidHere(item.letters[miss.at], word!.parts[miss.at])}>
              {whyMissed({ item, word: word!, miss, brief, full })}
            </WordLetterRow>
          ))}
        </LetterRows>
      )}
      {split && word && !right && (elsewhere.length > 0 || misses.length === 0) && <SplitCompare word={word} split={split} notes={elsewhere} typed={typed} />}
    </>
  );
}

/**
 * Why a letter is one to look at again: what it was read as, the two side by
 * side, and why it's the one and not the other. `brief` leaves that out, but for
 * a Sheva or a doubled letter, which are what this practice is about.
 */
function whyMissed({ item, word, miss, brief, full }: { item: WordItem; word: SplitWord; miss: Miss; brief: boolean; full: boolean }): ReactNode {
  if (miss.kind === 'sheva') {
    return (
      <>
        <Markdown copy={ui(miss.vocal ? 'by-syllable.sheva-as-silent' : 'by-syllable.sheva-as-vocal')} />
        <CompareTiles right={<SpanFigure span={miss.right} sheva={miss.vocal ? 'vocal' : 'silent'} />} yours={<SpanFigure span={miss.typed} sheva={miss.vocal ? 'silent' : 'vocal'} />} />
        <RichText text={whyShevaAt(word, miss.at)} />
      </>
    );
  }
  if (miss.kind === 'doubled') {
    return (
      <>
        {/* Typed whole, a doubled letter typed once isn't in one syllable: it's just once. */}
        <Markdown copy={ui(miss.doubles ? (full ? 'full.said-once' : 'by-syllable.kept-together') : 'by-syllable.typed-twice')} />
        <CompareTiles right={<SpanFigure span={miss.right} />} yours={<SpanFigure span={miss.typed} />} />
        <RichText text={whyDoubledAt(word, miss.at, item.pointed!.parts[miss.at].letter.name)} />
      </>
    );
  }
  if (brief || miss.kind === 'other') return null;
  if (miss.kind === 'look-alike') return <LookAlikeWhy mixUp={miss.mixUp} />;
  if (miss.kind === 'letter') {
    return (
      <>
        <RichText text={ui('by-syllable.letter-as').text.replaceAll('{typed}', miss.typed)} />
        <CompareTiles
          right={<FormsFigure forms={[miss.letter.letter]} name={miss.letter.name} translit={miss.letter.translit || '–'} />}
          yours={<FormsFigure forms={miss.readAs.map((l) => l.letter)} name={miss.readAs.map((l) => l.name).join(', ')} translit={miss.typed} />}
        />
      </>
    );
  }
  const { vowel } = miss.part;
  // A kamats katan is an exception, not a vowel mark to tell apart from another: its note says so. Nor is a furtive Patah, said before its letter. A vowel letter (וֹ) has no mark to take off.
  if (!vowel || vowel.name === KAMATS_KATAN || miss.part.furtive) return <VowelSlipNote item={item} slip={{ index: miss.at, part: miss.part, typed: miss.typed }} />;
  return (
    <>
      <RichText text={ui(miss.typed ? 'by-syllable.vowel-as' : 'by-syllable.vowel-left-out').text.replaceAll('{vowel}', vowel.name).replaceAll('{typed}', miss.typed)} />
      <VowelCompare form={item.letters[miss.at].letter} part={miss.part} typed={miss.typed} />
    </>
  );
}

const KAMATS_KATAN = 'Kamats katan';

/** Every sound right, but split in another place: the word split both ways, and why each letter goes where it does. Not a letter's row, as it's about the word and not one letter. */
function SplitCompare({ word, split, notes, typed }: { word: SplitWord; split: SplitReading; notes: SplitNote[]; typed: string[] }) {
  // A hyphen between a letter and its vowel, with the rest right, has no letter's note to explain it: the rule does.
  const why = notes.length > 0 ? notes.map((n) => (n.part.sheva ? whyShevaAt(word, n.at) : noteText(n))) : [ui('split.rule').text];
  const right = { forms: syllablesIn(word).map((s) => s.form), translit: splitTranslit(word) };
  return (
    <div className="split-compare" data-testid="split-compare">
      <Markdown copy={ui('by-syllable.split')} />
      <CompareTiles right={<SpanFigure span={right} />} yours={<SpanFigure span={typedSpan(word, split.ways, typed)} />} />
      {why.map((text) => (
        <RichText key={text} text={text} />
      ))}
    </div>
  );
}

/** Why a Sheva is vocal or silent where it sits, or what that means for the split when the rules don't settle it. */
function whyShevaAt(word: SplitWord, at: number): string {
  const reason = shevaReason(word, at);
  const part = word.parts[at];
  return reason === 'long' ? noteText({ kind: part.sheva!.said === 'silent' ? 'extra' : 'missing', at, part }) : shevaWhy({ word, at, reason });
}

/** Why a letter is doubled, or isn't. */
function whyDoubledAt(word: SplitWord, at: number, name: string): string {
  const part = word.parts[at];
  if (part.dagesh?.doubles) return `${ui('doubled.after-vowel').text.trim()} ${ui('by-syllable.doubled').text.trim()}`.replaceAll('{letter}', name);
  // Under the typed side, which draws it twice with a dagesh: the word itself has none.
  if (!part.dagesh) return ui('by-syllable.no-dagesh').text.replaceAll('{letter}', name).replaceAll('{word}', word.word);
  if (at > 0) return noteText({ kind: 'extra-after-sheva', at, part });
  return ui(isHardened(part) ? 'doubled.start-hard' : 'doubled.start').text.replaceAll('{letter}', name);
}

/** Syllables with a bar at each split, over how they read, and which kind of `sheva` that makes it. As typed, when they can't be shown in Hebrew. */
const SpanFigure = ({ span, sheva }: { span: Span; sheva?: 'vocal' | 'silent' }) =>
  span.forms ? (
    <>
      <span className="compare-glyph span-he" dir="rtl">
        {span.forms.map((form, i) => (
          <Fragment key={i}>
            {i > 0 && <i />}
            <He>{form}</He>
          </Fragment>
        ))}
      </span>
      <figcaption className="span-caption">
        <span className="word-translit">{span.translit}</span>
        {sheva && <span className={`kind-chip ${sheva}`}>{ui(`sheva.tag-${sheva}`).text.trim()}</span>}
      </figcaption>
    </>
  ) : (
    <span className="span-typed">{span.translit}</span>
  );

/**
 * A letter as its note teaches it here, named in full ("Doubled Gimel with vocal
 * Sheva"): a doubled one as it starts its syllable (`me`, not `mme`), and a vocal
 * Sheva without the "or silent" it has on its own, since where it sits says which it is.
 */
function asSaidHere(letter: WordLetter, part: SplitPart): WordLetter {
  const sheva = part.sheva && ui(part.sheva.said === 'silent' ? 'sheva.tag-silent' : 'sheva.tag-vocal').text.trim();
  const name = sheva ? `${part.sheva!.name} with ${sheva} Sheva` : letter.name;
  const twice = part.dagesh?.doubles ? part.dagesh.halves[0].translit.repeat(2) : null;
  return {
    ...letter,
    name: part.dagesh?.doubles ? `Doubled ${name}` : name,
    unshown: [...(letter.unshown ?? []), ...(twice ? readingsOf(letter).filter((r) => r.startsWith(twice)) : [])],
    sound: part.sheva?.said === 'vocal' ? letter.sound?.replace(/, or silent$/, '') : letter.sound,
  };
}
