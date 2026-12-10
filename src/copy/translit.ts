/**
 * Whether a transliteration is a single sound (', v, kh) rather than a word. A
 * single sound is shown boxed, because a lone apostrophe (for א and ע) is easy to
 * miss at text size. Shared by the Translit component and `backticks` in copy.
 */
export const isTranslitSymbol = (text: string): boolean => Array.from(text.normalize('NFC')).length <= 2;
