// What there is to do in Vocab, for What's next at the end of anything in the
// app (src/engine/whatsNext.ts): the verse of the day until it's been done
// today (none once the ready days have run out: days.ts), then the words ready for review, then the lesson on a word they've
// collected. App.tsx loads this on its own, for the ends outside Vocab.

import type { VocabCard, VocabNext } from '../engine/whatsNext';
import { vocabCopy } from './copy';
import { dayVerse } from './dayVerse';
import { todaysVerse } from './days';
import type { VocabProgress } from '../engine/storage';
import { dueWords, loadVocabDev, needsTranslit, toLearn, type VocabState } from './store';
import { lessonFor, wordById } from './words';

const vocab = (key: string) => vocabCopy('vocab', key).text.trim();

/** The words of a review a card shows; a longer one is cut there. */
const WORDS_SHOWN = 5;

/** `lessons`: the lessons they've really completed, which say whether they still need transliteration. */
export function vocabNext(state: VocabState, lessons: Record<string, unknown>, now = Date.now()): VocabNext {
  const cards: VocabCard[] = [];
  const today = todaysVerse(state, now);
  const verseDone = !!today?.done;
  if (today && !today.done)
    cards.push({ screen: 'verse', label: vocab('next-verse').replace('{n}', String(today.day)), title: dayVerse(today.verse).line.ref, status: vocabCopy('verse', 'home').text.trim(), go: vocab('next-verse-go') });
  const due = dueWords(state, now).flatMap((id) => wordById(id) ?? []);
  if (due.length > 0)
    cards.push({
      screen: 'review',
      label: vocab('next-review-label'),
      title: due.length === 1 ? vocab('next-review-one') : vocab('next-review-title').replace('{n}', String(due.length)),
      words: due.slice(0, WORDS_SHOWN).map((w) => w.hebrew),
      go: vocab('next-review-go'),
    });
  const collected = toLearn(state).map(lessonFor).find((l) => l !== undefined);
  if (collected) {
    const { word, video } = collected;
    // Right after today's verse they know where the word is from, so the card says what its lesson is.
    const fromToday = verseDone && word.id === today?.verse.word;
    cards.push({
      screen: word.id,
      label: vocab(fromToday ? 'next-word-today' : 'next-word'),
      word: { hebrew: word.hebrew, translit: needsTranslit(state.stage, lessons) ? word.translit : undefined },
      status: vocab(!fromToday ? 'next-word-collected' : video ? 'next-word-video' : 'next-word-card'),
      go: vocab('next-word-go'),
    });
  }
  return cards;
}

/** The same, from their saved words and verse days, read by the dev tools' clock on this device. */
export const savedVocabNext = (vocab: VocabProgress, lessons: Record<string, unknown>): VocabNext => vocabNext({ ...vocab, ...loadVocabDev() }, lessons);
