// Transliteration under the prototype's Hebrew words, until the learner can read
// without it: once they've done Full Sight Reading, it only shows in answers
// (the word, or a miss next to it).

import { createContext, Fragment, useContext, useEffect, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { verseWordAt } from '../../audio/verseTimes';
import { useSpeaker } from '../../audio/useSpeaker';
import { He, PlayButton, SpeakerIcon } from '../../components/Hebrew';
import { MAQAF } from '../../engine/phraseReading';
import { protoCopy } from './copy';
import { verseText, type Verse, type VocabWord } from './words';

/** Whether the learner still needs transliteration (needsTranslit in store.ts). */
export const TranslitShown = createContext(true);
export const useTranslitShown = () => useContext(TranslitShown);

/**
 * Says a word: a speaker with how the word sounds beside it, while the learner
 * needs that. After that it only says "Listen", so it never gives away how a
 * word reads.
 */
export function SayPill({ word }: { word: Pick<VocabWord, 'hebrew' | 'translit'> }) {
  const speaker = useSpeaker();
  const shown = useTranslitShown();
  const playable = speaker.canPlay(word.hebrew);
  const label = shown ? `Say ${word.translit}` : 'Play audio';
  return (
    <button type="button" className="vocab-say" disabled={!playable} aria-label={label} title={playable ? `${label} (S)` : 'No Hebrew voice available'} onClick={() => speaker.speak(word.hebrew)}>
      <SpeakerIcon />
      {shown ? <span className="vocab-say-translit">{word.translit}</span> : <span>{protoCopy('vocab', 'listen').text.trim()}</span>}
    </button>
  );
}

/**
 * A Hebrew word with its transliteration right under it, while the learner
 * needs it. `gloss`: what it means, under that, as a word of a card's verse has.
 * `mark`: the word being learned, in blue. `point`: what it points to, on a lesson page (אֵת's).
 */
export function Glossed({ hebrew, translit, gloss, mark = false, point = false, saying = false }: { hebrew: string; translit: string; gloss?: string; mark?: boolean; point?: boolean; saying?: boolean }) {
  const shown = useTranslitShown();
  return (
    <span className={`vocab-glossed ${mark ? 'marked' : ''} ${point ? 'pointed' : ''} ${saying ? 'saying' : ''}`}>
      <He>{mark ? <mark>{hebrew}</mark> : hebrew}</He>
      {shown && (
        <span className="vocab-glossed-translit" dir="ltr">
          {translit}
        </span>
      )}
      {gloss !== undefined && (
        <span className="vocab-glossed-gloss" dir="ltr">
          {gloss}
        </span>
      )}
    </span>
  );
}

/** A verse's words by index, with those a maqaf joins (כִּי־טוֹב) together: there's no space between them, and they stay on one line. */
export function joinedRuns(words: Verse['words']): number[][] {
  const runs: number[][] = [];
  words.forEach((_, i) => {
    if (words[i - 1]?.joined) runs[runs.length - 1].push(i);
    else runs.push([i]);
  });
  return runs;
}

/** Under a word of a verse that has no English word of its own (אֵת). */
export const NO_ENGLISH = '–';

/** A piece of the English without the punctuation around it: "light" in "light,'". */
const PIECE = /^(\W*)(.*?)(\W*)$/;

/**
 * A whole verse to read and hear, word by word: each with how it sounds and
 * what it means under it, then the verse in English. The card's own word is in
 * blue in both (`marks`: how the verse spells it). A tint only ever means the word being said: it's on the word and
 * its English, as in Reading Practice (src/audio/verseTimes.ts).
 */
export function GlossedVerse({ verse, marks }: { verse: Verse; marks: string[] }) {
  /** The word being said, while the verse plays. */
  const [saying, setSaying] = useState<number | null>(null);
  const playing = saying !== null;
  // Closing the card stops it. Only then: when the verse gives way to another sound, that one plays on.
  useEffect(() => () => void speaker.stop(), []);
  const text = verseText(verse);
  /** Say it from the start. A second press while it plays stops it, as Reading Practice's Play verse does. */
  const play = () => (playing ? void speaker.stop() : speaker.speakTimed(text, (seconds) => setSaying(seconds === null ? null : verseWordAt(text, seconds))));
  return (
    <>
      <div className={`vocab-verse-head ${playing ? 'playing' : ''}`}>
        <h3 className="vocab-verse-ref">{protoCopy('vocab', 'in-verse').text.trim().replace('{verse}', verse.reference)}</h3>
        <PlayButton text={text} label={`${playing ? 'Stop' : 'Play'} ${verse.reference}`} onPlay={play} />
      </div>
      <p className="vocab-verse" dir="rtl">
        {joinedRuns(verse.words).map((run) => (
          <span key={run[0]} className="vocab-verse-run">
            {run.map((i) => {
              const w = verse.words[i];
              return <Glossed key={i} hebrew={w.joined ? w.hebrew + MAQAF : w.hebrew} translit={w.translit} gloss={w.meaning || NO_ENGLISH} mark={marks.includes(w.hebrew)} saying={saying === i} />;
            })}
          </span>
        ))}
      </p>
      <p className="vocab-verse-english">
        "
        {verse.english.map((piece, i) => {
          const [, before, said, after] = PIECE.exec(piece.text)!;
          const own = piece.word !== null && marks.includes(verse.words[piece.word].hebrew);
          return (
            <Fragment key={i}>
              {i > 0 && ' '}
              <span className={saying !== null && piece.word === saying ? 'saying' : undefined}>
                {before}
                {own ? <strong>{said}</strong> : said}
                {after}
              </span>
            </Fragment>
          );
        })}
        "
      </p>
    </>
  );
}
