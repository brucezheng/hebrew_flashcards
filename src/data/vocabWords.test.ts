import { describe, expect, it } from 'vitest';
import manifest from '../../public/audio/manifest.json';
import { nfc } from '../engine/hebrew';
import { verseText } from '../engine/phraseReading';
import { PHRASE_VERSES } from './phrases';
import { PSALMS_VERSES } from './psalmPhrases';
import verseTimes from './verseTimes.json';
import { VOCAB_VERSES, VOCAB_WORDS, vocabVerseText } from './vocabWords';

const recorded = new Set(Object.keys(manifest).map(nfc));
const times = new Map(Object.entries(verseTimes as Record<string, number[]>).map(([v, t]) => [nfc(v), t]));
const read = [...PHRASE_VERSES, ...PSALMS_VERSES];
const verses = [...read, ...VOCAB_VERSES.map(vocabVerseText)];

describe('the vocab words', () => {
  it('are each listed once', () => {
    expect(new Set(VOCAB_WORDS.map((w) => nfc(w.word))).size).toBe(VOCAB_WORDS.length);
  });

  it.each(VOCAB_WORDS)('$translit has a recording, and its verse is one we have', ({ word, verse }) => {
    expect(recorded.has(nfc(word))).toBe(true);
    if (verse) expect(verses.map((v) => v.ref)).toContain(verse);
  });
});

describe('the vocab verses', () => {
  it('are only the ones no reading practice reads, each for a word', () => {
    const refs = VOCAB_VERSES.map((v) => v.ref);
    expect(new Set(refs).size).toBe(refs.length);
    expect(refs.filter((ref) => read.some((v) => v.ref === ref))).toEqual([]);
    expect(refs.filter((ref) => !VOCAB_WORDS.some((w) => w.verse === ref))).toEqual([]);
  });

  it.each(VOCAB_VERSES)('$ref has a recording, with a time for each word, in order', (verse) => {
    const text = verseText(vocabVerseText(verse));
    expect(recorded.has(text)).toBe(true);
    const starts = times.get(text);
    expect(starts).toHaveLength(text.split(/[ \u05BE]/).length);
    expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b));
  });
});
