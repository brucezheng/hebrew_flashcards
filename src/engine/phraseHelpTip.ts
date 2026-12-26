// The bubble on Reading Practice: Genesis 1's ? that says there's help behind it,
// shown until the help is opened or a first line has been read.

/** Kept on this device only, not synced: 'off' once the help has been opened or a line read. */
const KEY = 'hebrew-flashcards:phrase-help-tip';

export function isPhraseHelpTipOff(): boolean {
  try {
    return localStorage.getItem(KEY) === 'off';
  } catch {
    return false; // storage unavailable: no way to remember, so it may show again
  }
}

export function turnOffPhraseHelpTip(): void {
  try {
    localStorage.setItem(KEY, 'off');
  } catch {
    // storage unavailable: nothing to do
  }
}
