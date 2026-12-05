/**
 * A transliteration. A single sound (', v, kh) is shown large and boxed, because
 * a lone apostrophe (for א and ע) is easy to miss at text size. Words are shown as text.
 */
export function Translit({ text }: { text: string }) {
  const symbol = Array.from(text.normalize('NFC')).length <= 2;
  return <span className={symbol ? 'translit-symbol' : undefined}>{text}</span>;
}

/** A letter's transliterations, when it has more than one sound: b or v. */
export function Translits({ readings }: { readings: string[] }) {
  return (
    <>
      {readings.map((r, i) => (
        <span key={r}>
          {i > 0 && ' or '}
          <Translit text={r} />
        </span>
      ))}
    </>
  );
}
