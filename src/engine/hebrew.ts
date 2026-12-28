// Low-level Hebrew Unicode helpers: letters and points.

export const DAGESH = '\u05BC';
export const SHEWA = '\u05B0';
export const SHIN_DOT = '\u05C1';
export const SIN_DOT = '\u05C2';

const FINAL_TO_MEDIAL: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };

/** Hebrew letter (U+05D0–U+05EA), including final forms. */
export function isLetter(ch: string): boolean {
  return ch >= 'א' && ch <= 'ת';
}

/** Combining Hebrew mark: niqqud, dagesh, shin/sin dot, cantillation. Excludes maqaf (U+05BE). */
export function isMark(ch: string): boolean {
  const c = ch.codePointAt(0)!;
  return (
    (c >= 0x0591 && c <= 0x05bd) ||
    c === 0x05bf ||
    c === 0x05c1 ||
    c === 0x05c2 ||
    c === 0x05c4 ||
    c === 0x05c5 ||
    c === 0x05c7
  );
}

export function toMedial(letter: string): string {
  return FINAL_TO_MEDIAL[letter] ?? letter;
}

/** NFC-normalize. Use whenever comparing or keying pointed Hebrew. */
export function nfc(s: string): string {
  return s.normalize('NFC');
}

/** Remove every diacritic, leaving the letters. */
export function stripPoints(s: string): string {
  return Array.from(s.normalize('NFD')).filter((ch) => !isMark(ch)).join('');
}

/** A letter without its vowel mark, keeping its dagesh and shin or sin dot: לֹ → ל, שָּׁ → שּׁ. */
export const withoutVowel = (form: string) => nfc(form.normalize('NFD').replace(/[\u05B0-\u05BB\u05C7]/g, ''));
