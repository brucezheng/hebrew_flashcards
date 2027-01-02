import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import manifest from '../../public/audio/manifest.json';
import { PHRASE_VERSES } from '../data/phrases';
import { nfc, stripPoints } from '../engine/hebrew';
import { asInText, verseText as textOf } from '../engine/phraseReading';
import { parseTrueFalse } from '../engine/quiz';
import { isRight } from '../engine/words';
import { vocabCopy, vocabCopyIf } from './copy';
import { stepsOf } from './RoleSteps';
import { lessonsIn, buildCourse } from '../engine/lessons';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { vocabNext } from './next';
import { clock, collect, companyFor, dueWords, EMPTY, EMPTY_DEV, finishVerse, learn, LETTERS_AFTER, LEVELS, levelOf, loadVocabDev, needsTranslit, parseVocabDev, readingFor, READS_AFTER, reviewed, STAGES, STICKY, toLearn, VERSE_ASKS, verseAskFor, verseToday, WAIT_DAYS, whenDue, type VerseAsk, type VocabState } from './store';
import { parseVocabProgress } from '../engine/storage';
import { readingItem, retryHint } from './ReadWord';
import { joinedRuns } from './translit';
import { placeAt, timeIn } from './Video';
import { verseWordAt } from '../audio/verseTimes';
import { choiceById, formsInVerse, LESSONS, lessonFor, nextLesson, OTHER_WORDS, REVIEW_CHOICES, reviewQuestions, verseText, wordById, WORDS } from './words';
import { VOCAB_WORDS } from '../data/vocabWords';
import { dayVerse, DAY_ONE, RECORDING_START_MS, sayLine, stopAt, VERSE_CHOICES, verseChoices, verseLabel } from './dayVerse';
import { DAYS, READY_DAYS, todaysVerse } from './days';
import { speaker } from '../audio/speaker';
import verseTimes from '../data/verseTimes.json';

const NOW = new Date(2026, 11, 27, 11).getTime();
const later = (state: typeof EMPTY, days: number) => ({ ...state, daysAhead: state.daysAhead + days });

describe('vocab: words', () => {
  it('has a recording for everything it plays', () => {
    const recorded = new Set(Object.keys(manifest).map(nfc));
    for (const text of [...WORDS, ...OTHER_WORDS].map((w) => w.hebrew).concat(WORDS.map((w) => verseText(w.verse)))) expect(recorded.has(nfc(text)), text).toBe(true);
  });

  it('can light every verse as it plays, to its last word', () => {
    for (const { verse } of WORDS) expect(verseWordAt(verseText(verse), Infinity), verse.reference).toBe(verse.words.length - 1);
  });

  it('keeps words joined by a maqaf together', () => {
    const { words } = WORDS.find((w) => w.id === 'or')!.verse;
    expect(joinedRuns(words)).toEqual([[0], [1], [2, 3], [4, 5], [6], [7], [8], [9], [10], [11]]);
  });

  it.each(LESSONS.map((l) => [l.word.id, l] as const))('asks only questions with one answer in the %s lesson', (id, lesson) => {
    const quiz = parseTrueFalse(vocabCopy(id, 'Quiz').text);
    expect(quiz.length).toBeGreaterThanOrEqual(2);
    for (const q of lesson.questions) {
      expect(q.word).toBe(id);
      if (q.kind === 'true-false') expect(quiz[q.index]).toBeDefined();
      else if (q.kind === 'meaning' || q.kind === 'listen') {
        expect(q.options).toContain(q.word);
        expect(new Set(q.options).size).toBe(q.options.length);
        const choices = q.options.map(choiceById);
        expect(choices.every(Boolean)).toBe(true);
        // No two options to pick from mean the same, or look the same.
        const shown = choices.map((w) => (q.kind === 'meaning' ? w!.meaning : w!.hebrew));
        expect(new Set(shown).size).toBe(shown.length);
      }
    }
  });

  it('has a lesson on each of the next words the verse of the day brings in, in its order', () => {
    expect(LESSONS.map((l) => l.word.id)).toEqual(['elohim', 'or', 'tov', 'et', 'erets', 'shamayim', 'kara', 'yom', 'layla', 'ki', 'mayim']);
    // Each word is spelled as the launch list has it, and is found in the verse it gives (elohim's is the verse of the day's own, Genesis 1:3).
    for (const { word } of LESSONS.slice(1)) {
      const listed = VOCAB_WORDS.find((w) => nfc(w.word) === nfc(word.hebrew));
      expect(listed, word.id).toBeDefined();
      expect([listed!.translit, listed!.verse]).toEqual([word.translit, word.verse.reference]);
    }
  });

  it.each(LESSONS.map((l) => [l.word.id, l] as const))('has the copy the %s lesson shows', (id, lesson) => {
    for (const section of ['Card note', 'Memory hook']) expect(vocabCopy(id, section).text.trim()).toBeTruthy();
    for (const section of ['Video description', 'Video credit', 'Video about']) expect(!!vocabCopyIf(id, section), section).toBe(!!lesson.video);
    // A word with no English of its own can't be asked for by its meaning.
    const own = lesson.word.verse.words.filter((w) => formsInVerse(lesson.word).includes(w.hebrew));
    if (own.every((w) => !w.meaning)) expect(vocabCopyIf(id, 'Find it')).toBeDefined();
  });

  it("knows when a video is in its closing credits, from the player's time", () => {
    const message = (seconds: number) => JSON.stringify({ context: 'player.js', event: 'timeupdate', value: { seconds, duration: 187.8 } });
    const at = (seconds: number, credits?: number) => placeAt(timeIn(message(seconds))!, credits);
    expect(at(149, 149.5)).toBe('video');
    expect(at(149.5, 149.5)).toBe('credits');
    expect(at(180, 149.5)).toBe('credits');
    // Nothing's left to skip at the end, which is where skipping them goes.
    expect(at(187.8, 149.5)).toBe('end');
    // Only its "ended" event ends a video with no credits.
    expect(at(187.8)).toBe('video');
    expect(timeIn('{"event":"timeupdate"}')).toBeUndefined();
    expect(timeIn('not json')).toBeUndefined();
  });

  it('offers only the lessons on collected words, the newest first', () => {
    expect(nextLesson(EMPTY)).toBeUndefined();
    const both = collect(collect(EMPTY, 'or', NOW), 'tov', NOW + 1);
    expect(nextLesson(both)?.word.id).toBe('tov');
    const one = learn(both, ['tov'], NOW + 2);
    expect(nextLesson(one)?.word.id).toBe('or');
    expect(nextLesson(learn(one, ['or'], NOW + 3))).toBeUndefined();
    expect(lessonFor('erev')).toBeUndefined();
  });
});

describe('vocab: verses', () => {
  const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'reading-genesis-1')!;
  const translitOf = new Map((lesson as { words: { word: string; translit: string }[] }).words.map((w) => [asInText(w.word), w.translit]));

  it.each(WORDS.map((w) => [w.id, w] as const))('has %s in its verse, as the text and the app have it', (_, word) => {
    const text = PHRASE_VERSES.find((v) => v.ref === word.verse.reference)!;
    expect(nfc(verseText(word.verse))).toBe(textOf(text));
    for (const w of word.verse.words) expect(w.translit, w.hebrew).toBe(translitOf.get(asInText(w.hebrew)));
    const forms = formsInVerse(word);
    const found = word.verse.words.filter((w) => forms.includes(w.hebrew));
    // Every way it's spelled there is there.
    expect(new Set(found.map((w) => w.hebrew))).toEqual(new Set(forms));
    // The word has its English in the sentence too, for the card to show in blue, unless it has none (אֵת).
    if (found.some((w) => w.meaning)) expect(word.verse.english.some((piece) => piece.word !== null && forms.includes(word.verse.words[piece.word].hebrew))).toBe(true);
    // Asked for by its meaning, so nothing else in the verse can mean the same.
    const senses = [word.meaning, ...found.map((w) => w.meaning)];
    expect(word.verse.words.filter((w) => senses.includes(w.meaning))).toEqual(found);
  });
});

describe('vocab: lesson pages', () => {
  const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'reading-genesis-1')!;
  const translitOf = new Map((lesson as { words: { word: string; translit: string }[] }).words.map((w) => [asInText(w.word), w.translit]));
  const paged = LESSONS.filter((l) => l.page);

  it('has a page for et, in place of a video', () => {
    expect(paged.map((l) => l.word.id)).toEqual(['et']);
    for (const l of paged) expect(l.video).toBeUndefined();
  });

  it.each(paged.map((l) => [l.word.id, l] as const))('shows %s in phrases as their verses have them, and has the copy it asks for', (id, l) => {
    for (const block of l.page!) {
      if ('copy' in block) {
        expect(vocabCopy(id, block.copy).text.trim(), block.copy).toBeTruthy();
        continue;
      }
      if ('englishSteps' in block) {
        // Plain, then the verb, the subject and the object, then swapped round.
        expect(stepsOf(vocabCopy(id, block.englishSteps))).toHaveLength(5);
        continue;
      }
      const { reference, words, english } = block.phrase;
      const text = PHRASE_VERSES.find((v) => v.ref === reference)!;
      const phrase = nfc(words.map((w, i) => w.hebrew + (i === words.length - 1 ? '' : w.joined ? '־' : ' ')).join(''));
      expect(textOf(text), reference).toContain(phrase);
      for (const w of words) expect(w.translit, w.hebrew).toBe(translitOf.get(asInText(w.hebrew)));
      // Each part the Hebrew colors is colored in the English too, but the marker, which has no English.
      const roles = (list: { role?: string }[]) => new Set(list.map((w) => w.role).filter((r) => r && r !== 'marker'));
      expect(roles(english)).toEqual(roles(words));
      // The marker is אֵת, however it's spelled there.
      for (const w of words.filter((w) => w.role === 'marker')) expect(stripPoints(w.hebrew).endsWith('את')).toBe(true);
      // Stepped through: plain, then a step for each part.
      // A step for each role, after one with none picked out, unless it says what each step picks out; then that ends with them all.
      if (block.steps) expect(stepsOf(vocabCopy(id, block.steps))).toHaveLength(block.reveal?.length ?? new Set(words.map((w) => w.role).filter(Boolean)).size + 1);
      if (block.reveal) expect(new Set(block.reveal.at(-1))).toEqual(new Set(words.map((w) => w.role).filter(Boolean)));
    }
  });
});

describe('vocab: transliteration', () => {
  it('shows until Full Sight Reading is done, by their own progress or the stage chosen', () => {
    expect(lessonsIn(buildCourse(course, courseLetters, vowels)).map((l) => l.id)).toContain(READS_AFTER);
    const done = { [READS_AFTER]: { completedAt: NOW } };
    expect([needsTranslit('own', {}), needsTranslit('own', done)]).toEqual([true, false]);
    expect([needsTranslit('learning', done), needsTranslit('reads', {})]).toEqual([true, false]);
    expect(parseVocabDev('{"stage":"reads"}').stage).toBe('reads');
  });
});

describe('vocab: reading', () => {
  it('asks for letters once Sight Reading Letters is done, and the whole word after Full Sight Reading', () => {
    expect(lessonsIn(buildCourse(course, courseLetters, vowels)).map((l) => l.id)).toContain(LETTERS_AFTER);
    const letters = { [LETTERS_AFTER]: { completedAt: NOW } };
    const full = { ...letters, [READS_AFTER]: { completedAt: NOW } };
    expect([{}, letters, full].map((done) => readingFor('own', done))).toEqual([null, 'letters', 'full']);
    expect((['learning', 'letters', 'words', 'vowels', 'reads'] as const).map((stage) => readingFor(stage, {}))).toEqual([null, 'letters', 'letters', 'letters', 'full']);
  });

  it('asks the verse of the day first from Sight Reading Words on, as the furthest practice done asks it', () => {
    const ids = lessonsIn(buildCourse(course, courseLetters, vowels)).map((l) => l.id);
    for (const { after } of VERSE_ASKS) expect(ids).toContain(after);
    // Each comes after the one before it in the course.
    const order = VERSE_ASKS.map(({ after }) => ids.indexOf(after));
    expect(order).toEqual([...order].sort((a, b) => b - a));
    const done: Record<string, unknown> = { [LETTERS_AFTER]: {} };
    expect(verseAskFor('own', {})).toBeNull();
    expect(verseAskFor('own', done)).toBeNull();
    const asked = [...VERSE_ASKS].reverse().map(({ after }) => {
      done[after] = {};
      return verseAskFor('own', done);
    });
    expect(asked).toEqual(['letters', 'variants', 'vowels', 'full']);
    expect(STAGES.map((stage) => verseAskFor(stage, {}))).toEqual([null, null, null, 'letters', 'variants', 'vowels', 'full']);
  });

  it.each(DAYS.map((d) => [d.word, d] as const))("can ask for a day's word, %s, every way", (id) => {
    const word = wordById(id)!;
    for (const { ask } of VERSE_ASKS) {
      const item = readingItem(word, ask);
      expect([word.hebrew, word.form].filter(Boolean).map((t) => stripPoints(t!)), ask).toContain(stripPoints(item.word));
      expect(isRight(item, item.translit), ask).toBe(true);
    }
  });

  it('shows a word with the marks its practice has', () => {
    const shown = (id: string) => (['letters', 'variants', 'vowels', 'full'] as const).map((ask) => readingItem(wordById(id)!, ask)).map((i) => [nfc(i.word), i.translit]);
    expect(shown('or')).toEqual([['אור', "'vr"], ['אוֹר', "'or"], ['אוֹר', 'or'], ['אוֹר', 'or']].map(([w, t]) => [nfc(w), t]));
    expect(shown('tov').map(([w]) => w)).toEqual(['טוב', 'טוֹב', 'טוֹב', 'טוֹב'].map(nfc));
    expect(readingItem(wordById('shamayim')!, 'variants').word).toBe(nfc('שׁמים'));
  });

  it("hints at a first miss without the answer, and says which letter when it's just one", () => {
    const hint = (id: string, how: VerseAsk, typed: string) => renderToStaticMarkup(retryHint(readingItem(wordById(id)!, how), how, typed) as ReactElement);
    expect(hint('or', 'letters', "'vd")).toMatch(/Close!.*ר.*The rest is right/s);
    expect(hint('or', 'letters', "'vd")).not.toMatch(/<code|translit/);
    expect(hint('or', 'letters', 'zz')).toContain('Silent letters');
    expect(hint('or', 'variants', 'zz')).toContain('A dot');
    // A word with no dots isn't told to look for them.
    expect(hint('kara', 'variants', 'zz')).toContain('Silent letters');
    expect(hint('or', 'vowels', 'zz')).toContain('with its vowel');
    expect(hint('or', 'full', 'ur')).toMatch(/Close!.*וֹ/s);
  });

  it.each(WORDS.map((w) => [w.id, w] as const))('can ask to read %s both ways', (_, word) => {
    expect(readingItem(word, 'letters').gloss).toBeUndefined();
    // As it is, or else as its verse spells it.
    const full = readingItem(word, 'full');
    const typed = nfc(full.word) === nfc(word.hebrew) ? word.translit : word.verse.words.find((w) => w.hebrew === word.form)!.translit;
    expect(isRight(full, typed)).toBe(true);
  });

  it('asks for reading before the answers that say how a word sounds', () => {
    expect(reviewQuestions(['or', 'tov'], [], 'full').map((q) => q.kind)).toEqual(['read', 'read', 'meaning', 'meaning', 'verse', 'verse']);
  });
});

describe('vocab: levels', () => {
  it('go from new to learning, familiar at a 7-day wait and known at a 30-day one', () => {
    expect(levelOf(EMPTY, 'elohim')).toBe('new');
    let s = learn(EMPTY, ['elohim'], NOW);
    const seen = [levelOf(s, 'elohim')];
    for (let i = 1; i < WAIT_DAYS.length; i++) seen.push(levelOf((s = reviewed(s, 'elohim', 0, NOW)), 'elohim'));
    expect(seen).toEqual(['learning', 'learning', 'familiar', 'familiar', 'known', 'known', 'known']);
    // A sticky word is still being learned.
    expect(levelOf(reviewed(learn(EMPTY, ['elohim'], NOW), 'elohim', 2, NOW), 'elohim')).toBe('learning');
    for (const l of LEVELS) expect(vocabCopy('vocab', `level-${l}`).text).toBeTruthy();
  });
});

describe('vocab: review', () => {
  it('brings a learned word back tomorrow, then further apart', () => {
    let s = learn(EMPTY, ['elohim'], NOW);
    expect(dueWords(s, NOW)).toEqual([]);
    expect(whenDue(s, 'elohim', NOW)).toBe('tomorrow');
    s = later(s, 1);
    expect(dueWords(s, NOW)).toEqual(['elohim']);
    for (const days of WAIT_DAYS.slice(1)) {
      s = reviewed(s, 'elohim', 0, NOW);
      expect(whenDue(s, 'elohim', NOW)).toBe(`in ${days} days`);
      s = later(s, days);
      expect(dueWords(s, NOW)).toEqual(['elohim']);
    }
    // The longest wait is the last.
    expect(whenDue(reviewed(s, 'elohim', 0, NOW), 'elohim', NOW)).toBe('in 120 days');
  });

  it('goes back a step for one miss and two for both, but never past the 1-day wait', () => {
    const onStep = (step: number) => Array.from({ length: step - 1 }).reduce<typeof EMPTY>((s) => reviewed(s, 'elohim', 0, NOW), learn(EMPTY, ['elohim'], NOW));
    const after = (step: number) => [0, 1, 2].map((missed) => whenDue(reviewed(onStep(step), 'elohim', missed, NOW), 'elohim', NOW));
    expect(after(4)).toEqual(['in 30 days', 'in 7 days', 'in 3 days']);
    expect(after(2)).toEqual(['in 7 days', 'tomorrow', 'tomorrow']);
    expect(after(1)).toEqual(['in 3 days', 'tomorrow', 'later today']);
  });

  it('asks a sticky word again the same day, among others, before its 1-day wait counts', () => {
    const start = learn(EMPTY, ['elohim', 'or', 'tov', 'yom'], NOW);
    expect(companyFor(start, ['elohim'])).toEqual([]);
    const s = reviewed(reviewed(start, 'or', 0, NOW), 'elohim', 2, NOW);
    expect(s.words.elohim.box).toBe(STICKY);
    expect(dueWords(s, NOW)).toEqual([]);
    expect(dueWords({ ...s, hoursAhead: 1 }, NOW)).toEqual(['elohim']);
    // The one they know best comes first.
    expect(companyFor(s, ['elohim'])).toEqual(['or', 'tov']);
    expect([0, 1, 2].map((missed) => whenDue(reviewed(s, 'elohim', missed, NOW), 'elohim', NOW))).toEqual(['tomorrow', 'tomorrow', 'later today']);
  });

  it('asks what each word means, then to find each in its verse', () => {
    const mine = ['elohim', 'or', 'tov', 'yom', 'erev'];
    const questions = reviewQuestions(['or', 'elohim'], mine);
    expect(questions.map((q) => [q.kind, q.word])).toEqual([
      ['meaning', 'or'],
      ['meaning', 'elohim'],
      ['verse', 'or'],
      ['verse', 'elohim'],
    ]);
    for (const q of questions) if (q.kind === 'meaning') expect([q.options.includes(q.word), new Set(q.options).size, q.options.every((o) => mine.includes(o))]).toEqual([true, REVIEW_CHOICES, true]);
    // With few words of their own, the rest are others'.
    const [only] = reviewQuestions(['elohim'], ['elohim', 'or']);
    expect(only.kind === 'meaning' && [only.options.length, only.options.includes('or')]).toEqual([REVIEW_CHOICES, true]);
  });

  it("keeps a word's schedule when its lesson is done again", () => {
    const s = reviewed(later(learn(EMPTY, ['elohim'], NOW), 1), 'elohim', 0, NOW);
    expect(learn(s, ['elohim'], NOW)).toBe(s);
  });

  it('loads whatever was saved', () => {
    for (const raw of [null, '', '{', 'null', '[]', '{"daysAhead":"2","stage":"x"}']) expect(parseVocabDev(raw)).toEqual(EMPTY_DEV);
    for (const saved of [null, 'x', [], { words: { elohim: null, or: { box: 'x' } }, collected: { tov: 3 }, verseDays: { 0: { at: 1, on: '2026-12-01' }, 2: { at: 1 } } }])
      expect(parseVocabProgress(saved)).toEqual({ words: {}, collected: {}, verseDays: {} });
    const s = later(learn(EMPTY, ['elohim'], NOW), 2);
    expect(parseVocabDev(JSON.stringify(s))).toEqual({ ...EMPTY_DEV, daysAhead: 2 });
    expect(parseVocabProgress(JSON.parse(JSON.stringify(s))).words).toEqual(s.words);
    expect(new Date(clock(s, NOW)).getDate()).toBe(29);
  });

  it("stamps a word's record with the real time, whatever the dev clock says, so syncing goes by it", () => {
    const s = reviewed(later(learn(EMPTY, ['elohim'], NOW), 3), 'elohim', 0, NOW + 1);
    expect(s.words.elohim.updatedAt).toBe(NOW + 1);
    expect(s.words.elohim.due).toBeGreaterThan(NOW + 3 * 86_400_000);
  });
});

describe('vocab: verse of the day', () => {
  const { line, whole } = dayVerse(DAY_ONE);
  /** A day can have just the first half of its verse, played from the whole verse's recording. */
  const half = dayVerse({ ...DAY_ONE, part: 'first-half' }).line;

  it("is day one's verse, all of it, as Reading Practice: Genesis 1 reads it", () => {
    expect(line).toBe(whole);
    expect(line.ref).toBe('Genesis 1:3');
    expect(line.words.map((w) => w.item.word)).toEqual(['וַיֹּאמֶר', 'אֱלֹהִים', 'יְהִי', 'אוֹר', 'וַיְהִי', 'אוֹר'].map(nfc));
    expect(line.words.every((w) => w.item.translit)).toBe(true);
    expect(half.english.map((e) => e.text).join(' ')).toBe('And God said, “Let there be light,”');
  });

  it('can play the first half from the whole verse, stopping in the pause after it', () => {
    const line = half;
    expect(Object.keys(manifest).map(nfc)).toContain(nfc(textOf(whole)));
    const starts = (verseTimes as Record<string, number[]>)[Object.keys(verseTimes).find((k) => nfc(k) === nfc(textOf(whole)))!];
    const stop = stopAt(whole, line.words.length)!;
    expect(stop).toBeGreaterThan(starts[line.words.length - 1]);
    expect(stop).toBeLessThan(starts[line.words.length]);
    expect(stopAt(whole, whole.words.length)).toBeNull();
  });

  describe('said', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });
    const last = line.words.length - 1;

    it('stops where a half line ends, with its last word heard even if time jumped there', () => {
      const line = half;
      const last = line.words.length - 1;
      const heard: (number | null)[] = [];
      vi.spyOn(speaker, 'hasFile').mockReturnValue(true);
      const stop = vi.spyOn(speaker, 'stop').mockReturnValue(true);
      vi.spyOn(speaker, 'speakTimed').mockImplementation((_, onTime) => {
        onTime(0);
        onTime(stopAt(whole, line.words.length)! + 0.1);
      });
      sayLine(line, whole, (i) => heard.push(i));
      expect(heard).toEqual([0, last]);
      expect(stop).toHaveBeenCalled();
    });

    it("goes word by word to the end when the recording won't play and there's no voice", async () => {
      const heard: (number | null)[] = [];
      vi.spyOn(speaker, 'hasFile').mockReturnValue(true);
      vi.spyOn(speaker, 'speakTimed').mockImplementation((_, __, onFileFail) => onFileFail!());
      sayLine(line, whole, (i) => heard.push(i));
      await vi.runAllTimersAsync();
      expect(heard).toEqual([...line.words.keys(), null]);
    });

    it("says the words without the recording when it sits loading and never starts (offline, say)", async () => {
      const heard: (number | null)[] = [];
      vi.spyOn(speaker, 'hasFile').mockReturnValue(true);
      // Its words' own recordings would load as slowly, so they go by with no sound.
      const each = vi.spyOn(speaker, 'speakEach');
      // Loading for good: its time stays at 0, and it neither fails nor ends.
      vi.spyOn(speaker, 'speakTimed').mockImplementation((_, onTime) => onTime(0));
      const stop = vi.spyOn(speaker, 'stop');
      sayLine(line, whole, (i) => heard.push(i));
      await vi.advanceTimersByTimeAsync(RECORDING_START_MS - 1);
      expect(heard).not.toContain(last);
      await vi.runAllTimersAsync();
      expect(stop).toHaveBeenCalled();
      expect(each).not.toHaveBeenCalled();
      expect(heard.at(-2)).toBe(last);
      expect(heard.at(-1)).toBeNull();
    });

    it('stops when asked to while the words go by with no sound', async () => {
      const heard: (number | null)[] = [];
      vi.spyOn(speaker, 'hasFile').mockReturnValue(true);
      vi.spyOn(speaker, 'speakTimed').mockImplementation((_, __, onFileFail) => onFileFail!());
      sayLine(line, whole, (i) => heard.push(i));
      await vi.advanceTimersByTimeAsync(800);
      speaker.stop();
      await vi.runAllTimersAsync();
      expect(heard).toEqual([0, 1, null]);
    });

    it('leaves a recording that has started to play on', async () => {
      vi.spyOn(speaker, 'hasFile').mockReturnValue(true);
      vi.spyOn(speaker, 'speakTimed').mockImplementation((_, onTime) => onTime(0.2));
      const stop = vi.spyOn(speaker, 'stop');
      const each = vi.spyOn(speaker, 'speakEach');
      sayLine(line, whole, () => {});
      await vi.runAllTimersAsync();
      expect(stop).not.toHaveBeenCalled();
      expect(each).not.toHaveBeenCalled();
    });

    it('gets to the last word when the voice breaks part way', () => {
      const heard: (number | null)[] = [];
      vi.spyOn(speaker, 'hasFile').mockReturnValue(false);
      vi.spyOn(speaker, 'speakEach').mockImplementation((_, onStep) => {
        onStep(0);
        speaker.failures++;
        onStep(null);
      });
      sayLine(line, whole, (i) => heard.push(i));
      expect(heard).toEqual([0, last, null]);
    });
  });

  it("asks for its word from four of the verse's, no two the same", () => {
    const translits = line.words.map((w) => w.item.translit);
    for (let chosen = 0; chosen < translits.length; chosen++) {
      const choices = verseChoices(translits, chosen);
      expect(choices).toHaveLength(VERSE_CHOICES);
      expect(choices.map((c) => c.i)).toContain(chosen);
      expect(new Set(choices.map((c) => c.translit)).size).toBe(VERSE_CHOICES);
    }
    // A verse with fewer words than that has them all.
    expect(verseChoices(['a', 'b', 'a'], 2).map((c) => c.i).sort()).toEqual([1, 2]);
  });

  it("teaches a word that's in it and has a word lesson", () => {
    const word = wordById(DAY_ONE.word)!;
    expect(line.words.map((w) => w.item.word)).toContain(nfc(word.hebrew));
  });
});

describe('vocab: collecting a word', () => {
  it('only collects it: nothing is learned or due until its lesson', () => {
    const state = collect(EMPTY, 'elohim', NOW);
    expect(toLearn(state)).toEqual(['elohim']);
    expect(state.words).toEqual({});
    expect(dueWords(later(state, 30), NOW)).toEqual([]);
    expect(collect(state, 'elohim')).toBe(state);
  });

  it('is learned, and no longer just collected, once its lesson is done', () => {
    const state = learn(collect(EMPTY, 'elohim', NOW), ['elohim'], NOW);
    expect(toLearn(state)).toEqual([]);
    expect(state.words.elohim).toBeDefined();
    expect(collect(state, 'elohim')).toBe(state);
  });

  it('keeps what was collected, newest first, and loads what was saved before collecting', () => {
    const state = collect(collect(EMPTY, 'tov', NOW + 1), 'elohim', NOW);
    expect(toLearn(state)).toEqual(['tov', 'elohim']);
    expect(toLearn({ ...EMPTY, ...parseVocabProgress(JSON.parse(JSON.stringify(state))) })).toEqual(['tov', 'elohim']);
    expect(parseVocabProgress({ words: {} }).collected).toEqual({});
  });
});

describe("what's next in Vocab", () => {
  const now = new Date(2026, 11, 3, 10).getTime();
  const screens = (state: VocabState) => vocabNext(state, {}, now).map((c) => c.screen);

  it('starts with the verse of the day, until it is done today', () => {
    expect(screens(EMPTY)).toEqual(['verse']);
    const done = finishVerse(EMPTY, 1, now);
    expect(finishVerse(done, 1, now)).toBe(done);
    expect(screens(done)).toEqual([]);
    expect(screens({ ...done, daysAhead: 1 })).toEqual(['verse']);
  });

  it('then has the words ready for review, then the lesson on a collected word', () => {
    const state = collect(finishVerse(learn(EMPTY, ['or', 'tov'], now - 2 * 86_400_000), 1, now), 'elohim', now);
    expect(screens(state)).toEqual(['review', 'elohim']);
    const [review] = vocabNext(state, {}, now);
    expect(review.title).toBe('Review 2 words');
    expect(review.words).toHaveLength(2);
  });

  it("offers today's word before an older one, which says which verse it's from", () => {
    const dayTwo = finishVerse(collect(EMPTY, 'or', now - 86_400_000), 2, now - 86_400_000);
    const older = { screen: 'or', label: 'New word', status: 'You collected this one in Psalm 119:105.' };
    expect(vocabNext(dayTwo, {}, now)).toMatchObject([{ screen: 'verse' }, older]);
    const dayThree = finishVerse(collect(dayTwo, 'tov', now), 3, now);
    expect(vocabNext(dayThree, {}, now)).toMatchObject([{ screen: 'tov', label: "Today's word" }]);
    expect(vocabNext(learn(dayThree, ['tov'], now), {}, now)).toMatchObject([older]);
  });

  it('leaves out transliteration for someone who reads without it', () => {
    const state = collect(finishVerse(EMPTY, 1, now), 'elohim', now);
    expect(vocabNext(state, {}, now)[0].word?.translit).toBe('elohim');
    expect(vocabNext(state, { [READS_AFTER]: true }, now)[0].word?.translit).toBeUndefined();
  });
});

describe('verse of the day: the days', () => {
  it('says which day it is with dev tools only', () => {
    expect(verseLabel(3, true)).toBe('Verse of the day · Day 3');
    expect(verseLabel(3, false)).toBe('Verse of the day');
  });

  const now = new Date(2026, 11, 3, 10).getTime();
  /** Today's day, after doing the verse on each of these days from now (0 today, 1 tomorrow…), looked at `on` days from now. */
  const dayAfter = (done: number[], on: number) => {
    const state = done.reduce((s, d) => ({ ...finishVerse({ ...s, daysAhead: d }, verseToday({ ...s, daysAhead: d }, now).day, now), daysAhead: 0 }), EMPTY);
    return todaysVerse({ ...state, daysAhead: on }, now);
  };

  it('starts at day 1, and moves on a day with each new day the verse is done', () => {
    expect(dayAfter([], 0)).toMatchObject({ day: 1, done: false });
    expect(dayAfter([0], 0)).toMatchObject({ day: 1, done: true });
    expect(dayAfter([0], 1)).toMatchObject({ day: 2, done: false });
    expect(dayAfter([0, 1], 1)?.verse.ref).toBe('Psalm 119:105');
  });

  it("doesn't skip a verse for a day missed", () => {
    expect(dayAfter([0], 5)).toMatchObject({ day: 2, done: false });
    expect(dayAfter([0, 3], 9)).toMatchObject({ day: 3, done: false });
  });

  it('steps aside once every ready day is done, and not on the day the last one is', () => {
    const all = DAYS.map((_, i) => i);
    expect(dayAfter(all, READY_DAYS - 1)).toMatchObject({ day: READY_DAYS, done: true });
    expect(dayAfter(all, READY_DAYS)).toBeNull();
  });

  it('has its days in order, each with a word lesson', () => {
    expect(DAYS.map((d) => d.day)).toEqual(DAYS.map((_, i) => i + 1));
    expect(DAY_ONE).toBe(DAYS[0]);
    for (const d of DAYS) expect(lessonFor(d.word), d.ref).toBeDefined();
  });

  it.each(DAYS)("day $day, $ref: its word is in it, and it has a recording with a time for each word", (d) => {
    const { line, whole } = dayVerse(d);
    const word = wordById(d.word)!;
    expect(line.words.some((w) => nfc(w.item.word) === nfc(d.form ?? word.hebrew)), word.hebrew).toBe(true);
    expect(line.english.some((piece) => piece.word !== null)).toBe(true);
    const text = textOf(whole);
    expect(Object.keys(manifest).map(nfc)).toContain(text);
    const starts = (verseTimes as Record<string, number[]>)[text];
    expect(starts, text).toHaveLength(whole.words.length);
  });

  it('reads the new verses by the course rules', () => {
    const translits = (ref: string) => dayVerse({ day: 0, ref, part: 'whole', word: '' }).line.words.map((w) => w.item.translit).join(' ');
    expect(translits('Psalm 119:105')).toBe("ner leragli devarekha ve'or lintivati");
    expect(translits('Psalm 24:1')).toBe("ledavid mizmor ladonay ha'arets umelo'ah tevel veyoshve vah");
    expect(translits('Psalm 19:2')).toBe("hashamayim mesaperim kevod el uma'ase yadav magid harakia");
    expect(translits('Psalm 34:9')).toBe("ta'amu ure'u ki tov adonay ashre hagever yeẖese bo");
    expect(translits('Deuteronomy 6:5')).toBe("ve'ahavta et adonay elohekha bekhol levavekha uvekhol nafshekha uvekhol me'odekha");
  });
});

describe('vocab: verse days', () => {
  const day = (d: number) => new Date(2026, 11, d, 10).getTime();

  it('starts at day 1, and moves on a day on each new calendar day after one is done', () => {
    expect(verseToday(EMPTY, day(1))).toEqual({ day: 1, done: false });
    const one = finishVerse(EMPTY, 1, day(1));
    expect(one.verseDays['1']).toEqual({ at: day(1), on: '2026-12-01' });
    expect(verseToday(one, day(1) + 3_600_000)).toEqual({ day: 1, done: true });
    expect(verseToday(one, day(2))).toEqual({ day: 2, done: false });
  });

  it("doesn't skip a day that was missed", () => {
    const one = finishVerse(EMPTY, 1, day(1));
    expect(verseToday(one, day(5))).toEqual({ day: 2, done: false });
    const two = finishVerse(one, 2, day(5));
    expect(verseToday(two, day(5))).toEqual({ day: 2, done: true });
    expect(verseToday(two, day(6))).toEqual({ day: 3, done: false });
  });

  it("goes by the dev tools' clock", () => {
    const one = finishVerse(EMPTY, 1, day(1));
    expect(verseToday({ ...one, daysAhead: 1 }, day(1))).toEqual({ day: 2, done: false });
    expect(finishVerse({ ...one, daysAhead: 1 }, 2, day(1)).verseDays['2'].on).toBe('2026-12-02');
  });

  it("leaves the live site on the real clock and the learner's real progress, whatever the dev tools saved", async () => {
    const getItem = () => JSON.stringify({ daysAhead: 3, hoursAhead: 2, stage: 'reads' });
    vi.stubGlobal('localStorage', { getItem, setItem: () => {}, removeItem: () => {} });
    try {
      expect(loadVocabDev()).toEqual({ daysAhead: 3, hoursAhead: 2, stage: 'reads' });
      vi.stubEnv('DEV', false);
      vi.resetModules();
      const live = await import('./store');
      expect(live.loadVocabDev()).toEqual(EMPTY_DEV);
    } finally {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
      vi.resetModules();
    }
  });
});
