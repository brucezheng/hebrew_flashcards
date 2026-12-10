/**
 * Whether a transliteration on a card is a single sound (', v, kh) rather than a
 * word. A single sound is shown boxed, because a lone apostrophe (for א and ע) is
 * easy to miss at text size.
 */
export const isTranslitSymbol = (text: string): boolean => Array.from(text.normalize('NFC')).length <= 2;

/**
 * Every single sound a transliteration can be made of: each letter's and each
 * vowel's (docs/TRANSLITERATION.md). In copy, `backticks` holding one of these are
 * boxed like a card's; anything else (`av`, `yom`) is a word. A test checks that
 * every letter's transliteration is here.
 */
export const TRANSLIT_SOUNDS: ReadonlySet<string> = new Set(
  ["'", 'b', 'v', 'g', 'd', 'h', 'z', 'ẖ', 't', 'y', 'k', 'kh', 'l', 'm', 'n', 's', 'ts', 'p', 'f', 'r', 'sh', 'a', 'e', 'i', 'o', 'u'],
);

/** Whether `backticks` in copy hold a single sound rather than a word. */
export const isTranslitSound = (text: string): boolean => TRANSLIT_SOUNDS.has(text.normalize('NFC'));
