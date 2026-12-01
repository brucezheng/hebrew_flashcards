/**
 * A transliteration. A single sound (ʾ, ḇ, ᵊ) is shown large and boxed, because
 * marks like ʾ and ʿ are easy to miss at text size. Words are shown as text.
 */
export function Translit({ text }: { text: string }) {
  const symbol = Array.from(text.normalize('NFC')).length <= 2;
  return <span className={symbol ? 'translit-symbol' : undefined}>{text}</span>;
}
