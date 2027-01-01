// What says there's a new word in Vocab: a dot on its tab, from when a word is
// collected (in the verse of the day) until the tab is next opened.

import type { VocabProgress } from './storage';

/**
 * Kept on this device only, not synced: when the word behind the dot was
 * collected (epoch ms, its `at`), until the tab is opened. So the dot is only
 * on the device the word was collected on, and a word seen there isn't still
 * new on another.
 */
const NEW_WORD_KEY = 'hebrew-flashcards:vocab-new-word';

/** When the newest word collected here and not looked at yet was collected; null when there's none. */
export function loadNewWord(): number | null {
  try {
    return Number(localStorage.getItem(NEW_WORD_KEY)) || null;
  } catch {
    return null;
  }
}

/** With null, the tab has been opened. */
export function saveNewWord(at: number | null): void {
  try {
    if (at === null) localStorage.removeItem(NEW_WORD_KEY);
    else localStorage.setItem(NEW_WORD_KEY, String(at));
  } catch {
    // storage unavailable: it holds until the page is reloaded
  }
}

/** Whether that word is among these: not once its account has signed out, or its words were cleared. */
export const hasNewWord = (vocab: VocabProgress, at: number | null): boolean => at !== null && Object.values(vocab.collected).some((c) => c.at === at);
