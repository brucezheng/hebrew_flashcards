// Sight Reading Syllables: type a word's transliteration a syllable at a time,
// with a hyphen between syllables (src/engine/syllableReading.ts). It goes like
// Sight Reading (WordPractice.tsx): the same rounds, box and buttons, and a
// missed word quietly comes back a few words later.
//
// After every answer, right or not, the word plays, and each syllable lights up
// as it's said. Auto-play, beside Replay, turns that off (src/audio/wordAutoPlay.ts);
// Replay still plays it. Only the first of what an answer got wrong is explained:
// its sounds, or once those are right, where it's split.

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
import { findPointedMixUp, findVowelSlip, isLettersOnly } from '../engine/pointedWords';
import { findShevaSlip, isUnsplit, markSyllables, readSplit, typedSyllables, withoutHyphens, type SplitReading } from '../engine/syllableReading';
import { hasDoubled, hasSheva, splitTranslit, splitWord, syllablesIn, type SplitPart, type SplitWord } from '../engine/syllables';
import { answerWord, isRoundOver, mixUpReading, readingsOf, readLetters, specialCharacters, type WordItem, type WordLetter, type WordPractice } from '../engine/words';
import { He, SpeakerIcon } from './Hebrew';
import { isTypingTarget } from './StudySession';
import { noteText, SyllableRow } from './SyllableSplit';
import { feedbackHead, MixUpNote, TranslitAnswer } from './TranslitAnswer';
import { Switch } from './VowelMarks';
import { LetterNote, VowelSlipNote } from './WordPractice';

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
  onFinish: (result: WordPractice) => void;
  onExit: () => void;
}

export function SyllableReadingSession({ title, start, words, known: knownItems, lookAlikes, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(start);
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
  }, [practice.answered]);
  const specials = useMemo(() => [...specialCharacters(words), { char: '-' }], [words]);
  const known = useMemo(() => knownItems.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })), [knownItems]);
  const item = practice.words[practice.answered];
  const word = useMemo(() => splitWord(item), [item]);
  const answered = answer !== null;
  const split = answered && !gaveUp ? readSplit(item, word, answer) : null;
  const right = !!split?.right;
  const progress = progressThrough(practice.answered, practice.words.length - practice.answered);

  const play = () => speaker.speakTimed(item.word, (seconds) => setSaying(seconds === null ? null : syllableAt(item.word, seconds)));
  const toggleAutoPlay = () => {
    if (autoPlay) speaker.stop();
    setWordAutoPlay(!autoPlay);
    setAutoPlay(!autoPlay);
  };
  /** Shows the feedback and says the word: right here, in the key press or tap, as some browsers only play sound from one. */
  const show = (typed: string) => {
    setAnswer(typed);
    if (autoPlay) play();
  };

  const proceed = () => {
    if (!answered) return;
    speaker.stop();
    const after = answerWord(practice, right, RETRY_GAP, gaveUp ? undefined : readMs);
    if (isRoundOver(after)) return onFinish(after);
    setPractice(after);
    setAnswer(null);
    setGaveUp(false);
  };

  /** The Hebrew read right but the task misread: say so, and they try again. */
  const sendBack = (typed: string) => {
    if (isUnsplit(item, word, typed)) {
      const example = EXAMPLES.find((e) => e.word !== item.word)!.text;
      return (
        <div data-testid="word-unsplit">
          <RichText text={ui('by-syllable.unsplit').text.replaceAll('{example}', example)} />
        </div>
      );
    }
    return isLettersOnly(item, withoutHyphens(typed)) ? (
      <div data-testid="word-letters-only">
        <Markdown copy={ui('quiz.word-letters-only')} />
      </div>
    ) : null;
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
    <div className="session lesson">
      <div className="session-bar">
        <span className="mode-badge">{title}</span>
        <span className="count" data-testid="progress">
          {progress.current} / {progress.total}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${100 * progress.fraction}%` }} />
      </div>
      <div className="card quiz-card word-card syllable-reading" data-answer={splitTranslit(word)} data-question="word">
        <Markdown copy={ui('by-syllable.prompt')} className="quiz-prompt" />
        <div className="card-front">
          <He className="quiz-word">{item.word}</He>
          {right && item.gloss && (
            <div className="card-meaning" data-testid="word-meaning" lang="en" aria-hidden="true">
              <p>{item.gloss}</p>
              {wordNote && <Markdown copy={wordNote} className="card-meaning-note" />}
            </div>
          )}
        </div>
        <TranslitAnswer
          key={practice.answered}
          answer={answer}
          right={right}
          specials={specials}
          het={hasHet(item.translit)}
          sendBack={sendBack}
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
        />
        {answered && (
          <SyllableFeedback item={item} word={word} answer={answer} gaveUp={gaveUp} split={split} known={known} lookAlikes={lookAlikes} saying={saying}>
            <SoundButtons text={item.word} autoPlay={autoPlay} onReplay={play} onToggle={toggleAutoPlay} />
          </SyllableFeedback>
        )}
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> check, then continue
        {answered && (
          <>
            {' '}
            · <kbd>S</kbd> replay · <kbd>M</kbd> auto-play on or off
          </>
        )}{' '}
        · <kbd>Esc</kbd> leave
      </p>
    </div>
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

const SpeakerOffIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
    <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** How the word reads, its syllables (lighting up as they're said), the sound buttons (`children`), then what was off and why. */
function SyllableFeedback({
  item,
  word,
  answer,
  gaveUp,
  split,
  known,
  lookAlikes,
  saying,
  children,
}: {
  item: WordItem;
  word: SplitWord;
  answer: string;
  gaveUp: boolean;
  /** How the answer splits the word, when its sounds are right. */
  split: SplitReading | null;
  known: WordLetter[];
  lookAlikes: string[][];
  saying: number | null;
  children: ReactNode;
}) {
  const right = !!split?.right;
  const misread = !gaveUp && !split;
  const sounds = withoutHyphens(answer);
  const mixUp = misread ? findPointedMixUp(item, sounds, known, lookAlikes) : null;
  const sheva = misread && !mixUp ? findShevaSlip(item, word, answer) : null;
  const slip = misread && !mixUp && !sheva ? findVowelSlip(item, sounds) : null;
  const near = !!split || !!mixUp || !!sheva || !!slip;
  // As it was typed when it's right: the Yod of `e-lo-hiym` can be there or not.
  const typed = typedSyllables(answer);
  const syllables = syllablesIn(word).map((s, i) => (right ? { ...s, translit: typed[i] } : s));

  // A note on each letter that wasn't read right, once each. A Sheva read as the other kind has its own.
  const readings = misread && !sheva ? readLetters(item, sounds, known) : [];
  const toLearn = readings.flatMap((r, i) => (!r.right && readings.findIndex((o) => !o.right && o.letter.letter === r.letter.letter) === i ? [asSaidHere(r.letter, word.parts[i])] : []));
  const mixUpAt = mixUp && mixUpReading(item, readings, mixUp)?.letter.letter;

  const rules = gaveUp ? [ui(hasDoubled([word]) ? 'split.rule-doubled' : 'split.rule').text, ...(hasSheva(word) ? [ui('split.rule-sheva').text] : [])] : [];
  // A hyphen between a letter and its vowel, with the rest right, has no letter's note to explain it: the rule does.
  const splitNotes = split && !right ? (split.notes.length > 0 ? split.notes.map(noteText) : [ui('split.rule').text]) : [];
  const shevaNote = sheva ? [noteText({ kind: sheva.vocal ? 'missing' : 'extra', at: sheva.at, part: word.parts[sheva.at] })] : [];
  return (
    <div className={`feedback ${right ? 'right' : gaveUp ? 'shown' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{gaveUp ? "Here's how it reads" : feedbackHead(right, near)}</p>
      <p className="word-answer">
        <He className="inline-he">{word.word}</He> is <strong className="word-translit">{syllables.map((s) => s.translit).join('-')}</strong>
      </p>
      {/* The meaning shows under the word, outside this status region: said here too, so screen readers announce it. */}
      {right && item.gloss && (
        <div className="visually-hidden" lang="en">
          <Markdown copy={ui('quiz.word-meaning-lead')} />
          <p>{item.gloss}</p>
        </div>
      )}
      <SyllableRow plain syllables={syllables} saying={saying} marks={misread ? markSyllables(item, word, answer) : null} />
      {children}
      {split && !right && (
        <>
          <Markdown copy={ui('by-syllable.split')} className="split-lead" />
          <TypedSplit word={word} split={split} typed={typed.join('-')} />
        </>
      )}
      {[...rules, ...splitNotes, ...shevaNote].map((text) => (
        <RichText key={text} text={text} className="split-note" />
      ))}
      {mixUp && !mixUpAt && <MixUpNote mixUp={mixUp} />}
      {slip && <VowelSlipNote item={item} slip={slip} />}
      {toLearn.length > 0 && (
        <ul className="letter-notes" dir="rtl" aria-label="Letters to look at again" data-testid="letter-notes">
          {toLearn.map((l) => (
            <li key={l.letter}>
              <LetterNote letter={l} mixUp={mixUpAt === l.letter ? mixUp : null} yod={false} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * A letter as its note teaches it here: a doubled one as it starts its syllable
 * (`me`, not `mme`), and a vocal Sheva without the "or silent" it has on its own,
 * since where it sits says which it is.
 */
function asSaidHere(letter: WordLetter, part: SplitPart): WordLetter {
  const twice = part.dagesh?.doubles ? part.dagesh.halves[0].translit.repeat(2) : null;
  return {
    ...letter,
    unshown: [...(letter.unshown ?? []), ...(twice ? readingsOf(letter).filter((r) => r.startsWith(twice)) : [])],
    sound: part.sheva?.said === 'vocal' ? letter.sound?.replace(/, or silent$/, '') : letter.sound,
  };
}

/** "You typed מַ|בְדִּיל `ma-vdil`": where the hyphens split the word, green where it does split and red where it doesn't. */
function TypedSplit({ word, split, typed }: { word: SplitWord; split: SplitReading; typed: string }) {
  const picked = [...split.picked].sort((a, b) => a - b);
  return (
    <p className="typed-split" data-testid="typed-split">
      <span className="muted">{ui('by-syllable.you-typed').text.trim()}</span>
      {split.whole && (
        <span className="typed-split-he" dir="rtl" aria-hidden="true">
          {syllablesIn(word, picked).map((s, i) => (
            <Fragment key={i}>
              {i > 0 && <i className={word.breaks.includes(picked[i - 1]) ? 'right' : 'extra'} />}
              <He>{s.form}</He>
            </Fragment>
          ))}
        </span>
      )}
      <span className="md-translit">{typed}</span>
    </p>
  );
}
