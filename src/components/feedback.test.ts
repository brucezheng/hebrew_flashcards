// What a learner reads right after each kind of answer: the cards rendered as
// they are once answered, so nothing said in the sheet can go missing unnoticed.

import { createElement, type ComponentProps, type FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ui } from '../copy/content';
import { courseLetters, vowels } from '../data/alphabet';
import { course, LOOK_ALIKES } from '../data/course';
import { buildCourse, lessonParts, lessonsIn, startPractice, type Lesson, type LessonItem, type Exercise, type Question } from '../engine/lessons';
import { syllablesIn, type SplitWord } from '../engine/syllables';
import { DOUBLED, LetterQuestionResult, SHEVA } from './DoubledOrNot';
import { letterSlip, QuestionCard, SoundCheckCard, soundsFeedback, soundSlip, SyllableQuestionCard, syllableNote, TrueFalseQuestion, TypedQuestionCard } from './LessonScreen';
import { FeedbackSheet, QuestionRun } from './Question';
import { demoSplitWord, noteText, OpenClosedResult, SplitResult, splitRules, SyllableRow } from './SyllableSplit';

const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));
const lesson = (id: string) => lessons.find((l) => l.id === id)!;
const itemOf = (l: Lesson, id: string) => l.known.find((k) => k.id === id)!;
const noop = () => {};

/** A component's HTML as words: tags out, and each mark in it kept apart. */
const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim();
/** A piece of copy as it reads on the page. */
const copyText = (text: string) => words(text.replace(/[`*]/g, ' '));

function show<P extends object>(component: FunctionComponent<P>, props: P) {
  const html = renderToStaticMarkup(createElement(component, props));
  const at = html.indexOf('class="sheet pinned');
  const sheet = at < 0 ? '' : html.slice(at - 5);
  return {
    html,
    sheet: words(sheet),
    result: /data-result="(\w+)"/.exec(sheet)?.[1],
    /** Each answer, as its state and what's on it. */
    options: [...html.matchAll(/<button type="button" class="option (\w*)[^"]*"[^>]*>(.*?)<\/button>/g)].map(([, state, inside]) => `${state}: ${words(inside)}`),
  };
}

/** Continue comes last in the sheet, after all there is to read, and nothing in it is red or a score. */
function wellFormed({ html, sheet }: ReturnType<typeof show>, way = 'Continue') {
  expect(sheet.endsWith(`${way} Enter`)).toBe(true);
  expect(html).toContain('role="status"');
  expect(sheet).not.toMatch(/^\W*(wrong|incorrect|failed|mistake)\b/i);
  expect(html).not.toMatch(/class="[^"]*\b(again|wrong)\b/);
}

describe('picking a letter or its name', () => {
  const alphabet = lesson('alphabet-5');
  const ask = (id: string, others: string[], direction: Question['direction'] = 'name'): Question => ({ item: itemOf(alphabet, id), direction, options: [id, ...others].map((o) => itemOf(alphabet, o)) });
  const card = (question: Question, chosen: string | null, extra = {}) => show(QuestionCard, { question, chosen, onChoose: noop, lesson: alphabet, lookAlikes: LOOK_ALIKES, onContinue: noop, ...extra } as ComponentProps<typeof QuestionCard>);

  it('says nothing until it is answered, and hints at the number keys', () => {
    const asking = card(ask('ר', ['ד', 'ק', 'ת']), null);
    expect(asking.sheet).toBe('');
    expect(asking.options).toEqual([': Resh 1', ': Dalet 2', ': Kof 3', ': Tav 4']);
  });

  it('right: Correct, and what it is', () => {
    const said = card(ask('ר', ['ד', 'ק', 'ת']), 'ר');
    wellFormed(said);
    expect(said.result).toBe('right');
    expect(said.sheet).toMatch(/^Correct ר is Resh: r as in "run"/);
    expect(said.options.map((o) => o.split(':')[0])).toEqual(['right', 'dim', 'dim', 'dim']);
  });

  it.each(['name', 'letter'] as const)('a look-alike (%s): Close!, both letters, the hint and the tip', (direction) => {
    const said = card(ask('ר', ['ד', 'ק', 'ת'], direction), 'ד');
    wellFormed(said);
    expect(said.result).toBe('missed');
    expect(said.sheet).toMatch(/^Close!/);
    expect(said.sheet).toContain('Your answer');
    expect(said.sheet).toContain('Resh');
    expect(said.sheet).toContain('Dalet');
    expect(said.sheet).toContain("Dalet's roof pokes out, whereas Resh is smooth.");
    expect(said.sheet).toContain('A rounded corner with one leg.');
    expect(said.options.map((o) => o.split(':')[0])).toEqual(['right', 'yours', 'dim', 'dim']);
    expect(said.options[1]).toContain('Your answer');
  });

  it('any other letter: Not quite, both letters and the tip', () => {
    const said = card(ask('ר', ['ד', 'ק', 'ת']), 'ק');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Not quite/);
    expect(said.sheet).toContain('Resh');
    expect(said.sheet).toContain('Kof Your answer');
    expect(said.sheet).toContain('A rounded corner with one leg.');
  });

  it('says what the way on is, in a quick check', () => {
    wellFormed(card(ask('ר', ['ד', 'ק', 'ת']), 'ק', { continueLabel: 'Look at it again' }), 'Look at it again');
  });
});

describe('a vowel mark’s quality and length', () => {
  const vowelLesson = lesson('i-e-vowels');
  const card = (direction: 'quality' | 'length', chosen: string) =>
    show(QuestionCard, {
      question: { item: vowelLesson.items.find((i) => i.name === 'Seggol')!, direction, options: [], qualities: vowelLesson.qualities },
      chosen,
      onChoose: noop,
      lesson: vowelLesson,
      lookAlikes: LOOK_ALIKES,
      onContinue: noop,
    });

  it('right: which it is, without the list', () => {
    const quality = card('quality', 'e');
    wellFormed(quality);
    expect(quality.sheet).toContain('Correct Seggol is one of the e vowels.');
    expect(quality.html).not.toContain('vowel-rows');
    expect(card('length', 'short').sheet).toContain('Correct Seggol is short.');
  });

  it.each([
    ['quality', 'i', 'Seggol is one of the e vowels.'],
    ['length', 'long', 'Seggol is short.'],
  ] as const)('missed (%s): which it is, and every vowel mark in the lesson', (direction, chosen, is) => {
    const said = card(direction, chosen);
    wellFormed(said);
    expect(said.sheet).toContain(`Not quite ${is}`);
    expect(said.html).toContain('data-testid="vowel-rows"');
    for (const item of vowelLesson.items) expect(said.sheet).toContain(item.name);
  });
});

describe('typing a letter', () => {
  const alphabet = lesson('alphabet-5');
  const card = (id: string, answer: string) =>
    show(TypedQuestionCard, { question: { item: itemOf(alphabet, id), direction: 'translit', options: [] }, answer, lesson: alphabet, lookAlikes: LOOK_ALIKES, onAnswer: noop, onContinue: noop, onExit: noop });

  it('right: Correct, how it is written and how it sounds, for either of two sounds', () => {
    for (const typed of ['b', 'v']) {
      const said = card('ב', typed);
      wellFormed(said);
      expect(said.result).toBe('right');
      expect(said.sheet).toMatch(/^Correct ב is Bet, written b or v/);
      expect(said.sheet).not.toContain('you typed');
    }
  });

  it('a miss: what they typed, and the tip', () => {
    const said = card('ר', 'm');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Not quite ר is Resh, written r : r as in "run"\. \(you typed m \)/);
    expect(said.sheet).toContain('A rounded corner with one leg.');
    expect(said.html).toMatch(/class="word-input yours"/);
    expect(said.html).toContain('Your answer');
  });

  it('a look-alike: Close!, both letters and the hint', () => {
    const said = card('ר', 'd');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Close! You read ר .*Resh.* as ד .*Dalet/);
    expect(said.sheet).toContain("Dalet's roof pokes out, whereas Resh is smooth.");
    expect(said.sheet).toContain('you typed d');
  });

  it('Yod as an apostrophe: Close!, and what it is', () => {
    const said = card('י', "'");
    wellFormed(said);
    expect(said.sheet).toMatch(/^Close! Doesn't י look a lot like an apostrophe\?/);
  });

  it('"I don’t know": the answer and the tip, with nothing to compare', () => {
    const said = card('ר', '');
    wellFormed(said);
    expect(said.result).toBe('shown');
    expect(said.sheet).toMatch(/^Here's the answer ר is Resh/);
    expect(said.sheet).toContain('A rounded corner with one leg.');
    expect(said.sheet).not.toContain('you typed');
    expect(said.html).not.toContain('Your answer');
  });

  it('misreading the task gets a note and another try', () => {
    const bet = itemOf(alphabet, 'ב');
    expect(letterSlip(bet, 'bv', alphabet)).toBe('quiz.letter-both');
    expect(letterSlip(bet, 'bet', alphabet)).toBe('quiz.letter-name');
    expect(letterSlip(bet, 'ba', alphabet)).toBe('quiz.letter-vowels');
    for (const typed of ['b', 'v', 'k', 'm']) expect(letterSlip(bet, typed, alphabet)).toBeNull();
  });
});

describe('typing a syllable', () => {
  const kamats = lesson('a-vowels');
  const s = Object.values(kamats.syllables).flat().find((x) => x.card.name === 'Het' && x.form.includes('\u05B2'))!;
  const item = kamats.items.find((i) => i.name === 'Hataf patah')!;
  const card = (answer: string) =>
    show(SyllableQuestionCard, { question: { item, direction: 'translit', options: [], syllable: s }, syllable: s, answer, lesson: kamats, lookAlikes: LOOK_ALIKES, onAnswer: noop, onContinue: noop, onExit: noop } as unknown as ComponentProps<typeof SyllableQuestionCard>);
  const reads = /ח Het ẖ , then Hataf patah a \./;

  it('right: how it reads, letter by vowel', () => {
    const said = card('ẖa');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Correct/);
    expect(said.sheet).toMatch(reads);
  });

  it('the vowel off: Close!, which vowel it is, and its tip', () => {
    const said = card('ẖo');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Close! You read the letter right! The vowel is Hataf patah/);
    expect(said.sheet).toMatch(reads);
    expect(said.sheet).toContain('The two dots mean');
  });

  it('the letter read as a look-alike: Close!, both letters and the hint', () => {
    const said = card('ha');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Close! You read ח .*Het.* as ה .*He/);
    expect(said.sheet).toContain('He has a gap at the top left');
    expect(said.sheet).toContain('you typed ha');
  });

  it('both off: Not quite, the vowel’s tip and the letter’s note', () => {
    const said = card('zo');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Not quite/);
    expect(said.sheet).toContain('The two dots mean');
    expect(said.sheet).toContain('Guttural.');
  });

  it('"I don’t know": how it reads, and the vowel’s tip', () => {
    const said = card('');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Here's the answer/);
    expect(said.sheet).toMatch(reads);
    expect(said.sheet).toContain('The two dots mean');
  });

  it('misreading the task gets a note and another try', () => {
    expect(syllableNote(s, 'ẖ', kamats)).toBe('quiz.syllable-no-vowel');
    expect(syllableNote(s, 'a', kamats)).toBe('quiz.syllable-no-letter');
    expect(syllableNote(s, 'kamats', kamats)).toBe('quiz.syllable-name');
    const shevas = lesson('sheva');
    const vocal = Object.values(shevas.syllables).flat().find((x) => x.card.name === 'Lamed')!;
    expect(syllableNote(vocal, 'l', shevas)).toBe('quiz.syllable-silent-sheva');
    expect(syllableNote(s, 'zo', kamats)).toBeNull();
  });
});

describe('the quick check for a letter with two sounds', () => {
  const alphabet = lesson('alphabet-1');
  const bet = itemOf(alphabet, 'ב');
  const card = (step: 'one' | 'other', answer: string, more = {}) =>
    show(SoundCheckCard, { item: bet, step, first: step === 'other' ? 'b' : undefined, last: false, answer, lesson: alphabet, lookAlikes: LOOK_ALIKES, onAnswer: noop, onContinue: noop, onExit: noop, ...more });

  it('one of them right: now for the other', () => {
    const said = card('one', 'v');
    wellFormed(said, 'Next');
    expect(said.sheet).toContain('Correct v is one of them. Now for the other one!');
  });

  it('the other right: both, and the way on', () => {
    wellFormed(card('other', 'v'), 'Next letter');
    const last = card('other', 'v', { last: true });
    wellFormed(last, 'See all the letters');
    expect(last.sheet).toMatch(/^Correct ב is Bet, written b or v/);
  });

  it.each(['one', 'other'] as const)('missed or not known (at "%s"): the answer, and back to look at it again', (step) => {
    const missed = card(step, 'q');
    wellFormed(missed, 'Look at it again');
    expect(missed.sheet).toMatch(/^Not quite ב is Bet, written b or v .*you typed q/);
    const shown = card(step, '');
    wellFormed(shown, 'Look at it again');
    expect(shown.sheet).toMatch(/^Here's the answer ב is Bet/);
  });

  it('misreading the task gets a note and another try', () => {
    expect(soundSlip(bet, 'one', undefined, 'bv', alphabet)).toBe('quiz.letter-both');
    expect(soundSlip(bet, 'other', 'b', 'bv', alphabet)).toBe('quiz.letter-both-other');
    expect(soundSlip(bet, 'other', 'b', 'b', alphabet)).toBe('quiz.sound-same');
    expect(soundSlip(bet, 'one', undefined, 'bet', alphabet)).toBe('quiz.letter-name');
    expect(soundSlip(bet, 'one', undefined, 'ba', alphabet)).toBe('quiz.letter-vowels');
    expect(soundSlip(bet, 'other', 'b', 'v', alphabet)).toBeNull();
  });
});

/** Every exercise of a kind on the course's pages. */
const exercises = <K extends Exercise['kind']>(kind: K) => lessons.flatMap((l) => l.exercises.flat()).filter((e): e is Extract<Exercise, { kind: K }> => e.kind === kind);

describe('true or false', () => {
  it('says whether it is, and why, for every one in the course', () => {
    const questions = exercises('quiz').flatMap((e) => e.questions);
    expect(questions.length).toBeGreaterThan(5);
    for (const question of questions) {
      const right = show(TrueFalseQuestion, { question, chosen: question.answer, onChoose: noop, onContinue: noop });
      wellFormed(right);
      expect(right.sheet).toMatch(/^Correct/);
      const missed = show(TrueFalseQuestion, { question, chosen: !question.answer, onChoose: noop, onContinue: noop });
      wellFormed(missed);
      expect(missed.sheet).toContain(`Not quite It's ${question.answer ? 'true' : 'false'}.`);
      // The explanation is the same either way.
      expect(missed.sheet.endsWith(right.sheet.replace(/^Correct /, ''))).toBe(true);
      expect(missed.sheet.length).toBeGreaterThan(right.sheet.length);
    }
  });
});

describe('picking a letter’s two sounds', () => {
  const [{ items }] = exercises('sounds');
  const shin = items.find((i) => i.id === 'ש')!;
  const sheet = (picked: string[]) => show(FeedbackSheet, { ...soundsFeedback(shin, picked, items), onContinue: noop });

  it('says both sounds, and whose each stray one is', () => {
    expect(sheet(['sh', 's']).sheet).toMatch(/^Correct Shin \( ש \) makes sh and s \./);
    const close = sheet(['sh', 'b']);
    wellFormed(close);
    expect(close.sheet).toMatch(/^Close! Shin/);
    expect(close.sheet).toMatch(/You picked b , one of Bet's \( ב \) sounds\./);
    const none = sheet(['f', 'b']);
    expect(none.sheet).toMatch(/^Not quite Shin/);
    expect(none.sheet).toMatch(/You picked f , one of Pe's .*You picked b , one of Bet's/);
  });
});

describe('splitting a word into syllables', () => {
  const word = demoSplitWord('הַמַּיִם')!;
  const plain = demoSplitWord('הָאָרֶץ')!;
  const card = (w: SplitWord, picked: number[], phase: 'checked' | 'shown' = 'checked') => show(SplitResult, { word: w, picked, phase, onContinue: noop });
  const marks = (html: string) => [...html.matchAll(/class="split-mark (\w+)"/g)].map((m) => m[1]);

  it('right: how it splits, and what it means', () => {
    const said = card(word, word.breaks);
    wellFormed(said);
    expect(said.sheet).toMatch(/^Correct הַמַּיִם is ham-ma-yim "the water"/);
    expect(marks(said.html)).toEqual(['right', 'right']);
  });

  it('missed: each split that is off, and why', () => {
    const said = card(plain, [3]);
    wellFormed(said);
    expect(said.sheet).toMatch(/^Not quite/);
    expect(marks(said.html)).toEqual(['missing', 'missing', 'extra']);
    expect(said.sheet).toContain('אָ has a vowel of its own, so a new syllable starts there.');
    expect(said.sheet).toContain("ץ has no vowel, so it can't start a syllable.");
    expect(said.sheet).not.toContain('the earth');
  });

  it('one off: Close!', () => {
    expect(card(plain, [...plain.breaks, 3]).sheet).toMatch(/^Close!/);
    expect(card(word, [1, 2, 3]).sheet).toContain('is doubled, so the split goes through it.');
  });

  it('"I don’t know": the splits, and every rule behind them', () => {
    const said = card(word, [], 'shown');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Here's how it splits/);
    for (const rule of splitRules(word)) expect(said.sheet).toContain(copyText(rule));
  });

  it('has a sentence for every way a split can be off, with nothing left to fill in', () => {
    const parts = ['הַמַּיִם', 'הָאָרֶץ', 'בְּרֵאשִׁית', 'רוּחַ'].map((w) => demoSplitWord(w)!).flatMap((w) => w.parts);
    const said = parts.flatMap((part, at) => [noteText({ kind: 'missing', at, part }), noteText({ kind: 'extra', at, part })]);
    for (const text of said) {
      expect(text.length).toBeGreaterThan(10);
      expect(text).not.toMatch(/[{}]/);
    }
    expect(new Set(said.map((t) => t.replace(/[\u0590-\u05FF]+/g, ''))).size).toBeGreaterThanOrEqual(6);
  });
});

describe('open or closed', () => {
  const word = demoSplitWord('הָאָרֶץ')!;
  const answer = syllablesIn(word).map((s) => s.closed);
  const card = (marked: boolean[], phase: 'checked' | 'shown' = 'checked') => show(OpenClosedResult, { word, marked, phase, onContinue: noop });

  it('right: every syllable checked, and what it means', () => {
    const said = card(answer);
    wellFormed(said);
    expect(said.sheet).toMatch(/^Correct .*ha-'a-rets "the earth"/);
    expect(said.html.match(/data-state="right"/g)).toHaveLength(3);
  });

  it('missed: what each was marked, and how it ends', () => {
    const close = card([!answer[0], answer[1], answer[2]]);
    wellFormed(close);
    expect(close.sheet).toMatch(/^Close!/);
    expect(close.sheet).toContain('you: closed');
    expect(close.sheet).toContain("הָ ends in its vowel, so it's open.");
    expect(close.sheet).not.toContain('so it\'s closed');
    const all = card(answer.map((a) => !a));
    expect(all.sheet).toMatch(/^Not quite/);
    expect(all.sheet).toContain('a letter with no vowel, so it\'s closed.');
  });

  it('"I don’t know": how every one ends, with nothing marked', () => {
    const said = card([], 'shown');
    wellFormed(said);
    expect(said.sheet).toMatch(/^Here's how each one ends/);
    expect(said.sheet.match(/so it's (open|closed)\./g)).toHaveLength(3);
    expect(said.sheet).not.toContain('you:');
  });
});

describe('doubled or not, vocal or silent', () => {
  it.each([
    ['doubled', DOUBLED],
    ['sheva', SHEVA],
  ] as const)('%s: how the word splits, and why, however it was answered', (kind, asking) => {
    const questions = exercises(kind).flatMap((e) => e.words as Parameters<typeof asking.isFirst>[0][]);
    expect(questions.length).toBeGreaterThan(3);
    for (const question of questions) {
      const first = asking.isFirst(question as never);
      const why = copyText(asking.why(question as never));
      expect(why).not.toMatch(/[{}]/);
      const said = (answer: boolean | 'shown') => show(LetterQuestionResult, { asking, question, answer, onContinue: noop } as never);
      for (const [answer, head] of [[first, 'Correct'], [!first, 'Not quite'], ['shown', copyText(ui(asking.shown[first ? 0 : 1]).text)]] as const) {
        const card = said(answer);
        wellFormed(card);
        expect(card.sheet.startsWith(head)).toBe(true);
        expect(card.sheet).toContain(why);
      }
    }
  });
});

describe('the pieces they share', () => {
  it('a run says how far along it is, not how it is going', () => {
    const { html } = show(QuestionRun, { label: 'Lesson 2 · practice', progress: { current: 4, total: 10, fraction: 0.3 }, children: null });
    expect(words(html)).toBe('4 / 10');
    expect(html).toContain('role="group" aria-label="Lesson 2 · practice"');
  });

  it('syllables say what was typed for each, without red', () => {
    const { html } = show(SyllableRow, { syllables: syllablesIn(demoSplitWord('הָאָרֶץ')!), plain: true, marks: [null, 'la', ''] });
    expect([...html.matchAll(/data-state="(\w+)"/g)].map((m) => m[1])).toEqual(['right', 'missed', 'missed']);
    expect(words(html)).toContain('you: la');
    expect(html).toContain('look at this one again');
  });

  it('a lesson has a part for its introduction, each thing taught, and its practice', () => {
    expect(lessonParts(lesson('alphabet-1'))).toBe(lesson('alphabet-1').items.length + 2);
    expect(lessonParts(lesson('welcome'))).toBe(lesson('welcome').pages.length + 1);
  });

  it('every question a lesson can ask has something to say about a miss', () => {
    for (const l of lessons.filter((x) => x.items.length > 0)) {
      for (const question of startPractice(l, LOOK_ALIKES, () => 0.5).queue) {
        const typed = { answer: 'zzz', lesson: l, lookAlikes: LOOK_ALIKES, onAnswer: noop, onContinue: noop, onExit: noop };
        const said = question.syllable
          ? show(SyllableQuestionCard, { question, syllable: question.syllable, ...typed } as unknown as ComponentProps<typeof SyllableQuestionCard>)
          : question.direction === 'translit'
            ? show(TypedQuestionCard, { question, ...typed })
            : show(QuestionCard, { question, chosen: missFor(question), onChoose: noop, lesson: l, lookAlikes: LOOK_ALIKES, onContinue: noop });
        wellFormed(said);
        expect(said.result).toBe('missed');
        expect(said.sheet).toContain(question.item.name);
      }
    }
  });
});

/** An answer that isn't the question's. */
function missFor(question: Question): string {
  if (question.direction === 'quality') return question.qualities!.find((q) => !show(QuestionCard, { question, chosen: q, onChoose: noop, lesson: lesson('a-vowels'), lookAlikes: [], onContinue: noop }).sheet.startsWith('Correct')) ?? 'none';
  if (question.direction === 'length') return ['long', 'short', 'reduced'].find((x) => !show(QuestionCard, { question, chosen: x, onChoose: noop, lesson: lesson('a-vowels'), lookAlikes: [], onContinue: noop }).sheet.startsWith('Correct'))!;
  return question.options.find((o: LessonItem) => o.id !== question.item.id)!.id;
}
