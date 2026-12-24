import { isTranslitSymbol } from '../copy/translit';

/**
 * A transliteration. A single sound (', v, kh) is shown large and boxed, because
 * a lone apostrophe (for א and ע) is easy to miss at text size. Words are shown as text.
 */
export function Translit({ text }: { text: string }) {
  return <span className={isTranslitSymbol(text) ? 'translit-symbol' : undefined}>{text}</span>;
}

/** A letter's transliterations, when it has more than one sound: b or v. One that's typed as nothing (a silent yod) is a dash. */
export function Translits({ readings, boxed = false }: { readings: string[]; /** Boxes each, however long (`sha`), for one letter with its vowel. */ boxed?: boolean }) {
  return (
    <>
      {readings.map((r, i) => (
        <span key={r}>
          {i > 0 && ' or '}
          {boxed ? <span className="translit-symbol">{r || '–'}</span> : <Translit text={r || '–'} />}
        </span>
      ))}
    </>
  );
}
