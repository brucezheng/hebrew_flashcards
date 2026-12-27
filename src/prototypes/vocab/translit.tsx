// Transliteration under the prototype's Hebrew words, until the learner can read
// without it: once they've done Full Sight Reading, it only shows in answers
// (the word, or a miss next to it).

import { createContext, useContext, useEffect, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { verseWordAt } from '../../audio/verseTimes';
import { He, PlayButton } from '../../components/Hebrew';
import { MAQAF } from '../../engine/phraseReading';
import { verseText, type Verse } from './words';

/** Whether the learner still needs transliteration (needsTranslit in store.ts). */
export const TranslitShown = createContext(true);
export const useTranslitShown = () => useContext(TranslitShown);

/** A word's transliteration on a line of its own, while the learner needs it. */
export function TranslitLine({ text }: { text: string }) {
  return useTranslitShown() ? <p className="vocab-card-translit">{text}</p> : null;
}

/** A Hebrew word with its transliteration right under it, while the learner needs it. */
export function Glossed({ hebrew, translit, mark = false, saying = false }: { hebrew: string; translit: string; mark?: boolean; saying?: boolean }) {
  const shown = useTranslitShown();
  return (
    <span className={`vocab-glossed ${saying ? 'saying' : ''}`}>
      <He>{mark ? <mark>{hebrew}</mark> : hebrew}</He>
      {shown && (
        <span className="vocab-glossed-translit" dir="ltr">
          {translit}
        </span>
      )}
    </span>
  );
}

/** A whole verse to read and hear, with one word in color. Each word is lit as it's said, as in Reading Practice (src/audio/verseTimes.ts). */
export function GlossedVerse({ verse, mark }: { verse: Verse; mark: string }) {
  /** The word being said, while the verse plays. */
  const [saying, setSaying] = useState<number | null>(null);
  const playing = saying !== null;
  // Closing the card stops it.
  useEffect(() => {
    if (playing) return () => void speaker.stop();
  }, [playing]);
  const text = verseText(verse);
  const play = () => speaker.speakTimed(text, (seconds) => setSaying(seconds === null ? null : verseWordAt(text, seconds)));
  return (
    <>
      <p className="vocab-verse-ref">
        {verse.reference} <PlayButton text={text} label={`Play ${verse.reference}`} onPlay={play} />
      </p>
      <p className="vocab-verse" dir="rtl">
        {verse.words.map((w, i) => (
          <Glossed key={i} hebrew={w.joined ? w.hebrew + MAQAF : w.hebrew} translit={w.translit} mark={w.hebrew === mark} saying={saying === i} />
        ))}
      </p>
    </>
  );
}
