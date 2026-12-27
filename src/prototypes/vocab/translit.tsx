// Transliteration under the prototype's Hebrew words, until the learner can read
// without it: once they've done Full Sight Reading, it only shows in answers
// (the word, or a miss next to it).

import { createContext, useContext } from 'react';
import { He } from '../../components/Hebrew';
import { MAQAF } from '../../engine/phraseReading';
import type { Verse } from './words';

/** Whether the learner still needs transliteration (needsTranslit in store.ts). */
export const TranslitShown = createContext(true);
export const useTranslitShown = () => useContext(TranslitShown);

/** A word's transliteration on a line of its own, while the learner needs it. */
export function TranslitLine({ text }: { text: string }) {
  return useTranslitShown() ? <p className="vocab-card-translit">{text}</p> : null;
}

/** A Hebrew word with its transliteration right under it, while the learner needs it. */
export function Glossed({ hebrew, translit, mark = false }: { hebrew: string; translit: string; mark?: boolean }) {
  const shown = useTranslitShown();
  return (
    <span className="vocab-glossed">
      <He>{mark ? <mark>{hebrew}</mark> : hebrew}</He>
      {shown && (
        <span className="vocab-glossed-translit" dir="ltr">
          {translit}
        </span>
      )}
    </span>
  );
}

/** A whole verse to read, with one word marked. */
export function GlossedVerse({ verse, mark }: { verse: Verse; mark: string }) {
  return (
    <p className="vocab-verse" dir="rtl">
      {verse.words.map((w, i) => (
        <Glossed key={i} hebrew={w.joined ? w.hebrew + MAQAF : w.hebrew} translit={w.translit} mark={w.hebrew === mark} />
      ))}
    </p>
  );
}
