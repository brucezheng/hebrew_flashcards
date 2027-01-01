// What Reading Practice remembers about how someone reads a line
// (src/components/PhraseReading.tsx): whether they've seen its guide, and
// whether they want the Next word button.
//
// Kept on this device only, not synced: a phone and a computer are read on
// differently, and the guide is about the device in hand.

const GUIDE_KEY = 'hebrew-flashcards:phrase-guide';
const NEXT_KEY = 'hebrew-flashcards:phrase-next-button';

/** What storage wouldn't keep (blocked or full): it lasts until the page is closed. */
const unsaved: { guide?: true; next?: boolean | null } = {};

/** Whether the guide has been seen: it opens by itself once, before the first line. */
export function isPhraseGuideSeen(): boolean {
  if (unsaved.guide) return true;
  try {
    return localStorage.getItem(GUIDE_KEY) === 'seen';
  } catch {
    return false;
  }
}

export function markPhraseGuideSeen(): void {
  try {
    localStorage.setItem(GUIDE_KEY, 'seen');
  } catch {
    unsaved.guide = true;
  }
}

/**
 * Whether the Next word button is wanted, if that's been chosen. Null until it
 * is: then a phone, where Space is right under the thumb and room is short,
 * goes without it, and a wider screen has it.
 */
export function nextButtonChoice(): boolean | null {
  if (unsaved.next !== undefined) return unsaved.next;
  try {
    const saved = localStorage.getItem(NEXT_KEY);
    return saved === 'on' ? true : saved === 'off' ? false : null;
  } catch {
    return null;
  }
}

export function setNextButtonChoice(on: boolean): void {
  try {
    localStorage.setItem(NEXT_KEY, on ? 'on' : 'off');
    delete unsaved.next;
  } catch {
    unsaved.next = on;
  }
}
