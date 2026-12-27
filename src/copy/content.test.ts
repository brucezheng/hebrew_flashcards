import { demoFullLetters, demoSyllables, demoWordItem } from '../components/SightReadingDemo';
import { splitPieces } from '../components/SplitDemo';
import { demoSplitWord } from '../components/SyllableSplit';
import { describe, expect, it } from 'vitest';
import { courseLetters, letters, vowels } from '../data/alphabet';
import { nouns } from '../data/nouns';
import { suffixedNouns } from '../data/suffixes';
import { TOUR_STOPS } from '../components/LetterCardTour';
import { DEFAULT_SCROLL_TOUR, SCROLL_TOURS } from '../components/ScrollTour';
import { ABJAD_SENTENCE, ABJAD_STEPS } from '../components/AbjadSteps';
import { RA_STEPS } from '../components/RaName';
import { DOUBLING_STEPS } from '../components/DoublingSteps';
import { HARDENED } from '../components/DageshAlphabet';
import { noteKey, soundHistoryFor } from '../components/SoundChanges';
import { letterSoundsFor } from '../components/LetterSounds';
import { LETTER_SOUNDS } from '../data/letterSounds';
import { letterSoundsSteps } from '../engine/letterSounds';
import { SOUND_HISTORIES } from '../data/soundChanges';
import { stepPronunciations } from '../data/vowelSounds';
import { symbolKeys } from '../engine/soundChanges';
import { chartMarks } from '../engine/chart';
import { letterHistory, treeLetters } from '../engine/letterHistory';
import { UI_KEYS, copyDoc, ui } from './content';
import { renderMarkdown } from './render';
import { letterTable, readingsOf } from '../engine/words';

const nfc = (s: string) => s.normalize('NFC');
// The app's copy: the prototypes load their own (src/prototypes/vocab/copy.ts).
const contentFiles = Object.keys(import.meta.glob(['../content/**/*.md', '!../content/prototypes/**'])).map((p) => p.replace('../content/', ''));

describe('content files', () => {
  it('have every sentence the interface asks for', () => {
    for (const key of UI_KEYS) expect(ui(key).text.length).toBeGreaterThan(0);
  });

  it("have no note headings that don't match an entry (a typo would hide the note)", () => {
    const check = (file: string, keys: string[]) => {
      const known = new Set(keys.map(nfc));
      const orphans = copyDoc(file).sections.map((s) => s.key).filter((k) => !known.has(k));
      expect(orphans, `src/content/${file}`).toEqual([]);
    };
    check('notes/letters.md', courseLetters.map((l) => l.letter));
    check('notes/vowels.md', vowels.map((v) => v.name));
    check('notes/nouns.md', nouns.map((n) => n.lemma));
    check('notes/possessive.md', suffixedNouns.map((n) => n.lemma));
    check('sound-changes.md', Object.values(SOUND_HISTORIES).flatMap((w) => w.stages.map((s) => noteKey(w, s.id))));
  });

  it('give every tour one step for each of its stops (the start, what it points out, the end), in a numbered list straight after it', () => {
    const files = import.meta.glob<string>('../content/**/*.md', { query: '?raw', import: 'default', eager: true });
    // Each scroll tour is its own: `scroll-tour?tour=vowels`, or `scroll-tour?tour=paleo-hebrew` for a bare `scroll-tour`.
    // So is each word's letter sounds: `letter-sounds?word=yom`.
    const stops: Record<string, number> = {
      'letter-card': TOUR_STOPS.length,
      'abjad-steps': ABJAD_STEPS,
      'ra-name': RA_STEPS,
      'doubled-letter': DOUBLING_STEPS,
      'swallowed-letter': DOUBLING_STEPS,
      ...Object.fromEntries(Object.entries(SCROLL_TOURS).map(([tour, s]) => [`scroll-tour?tour=${tour}`, s.length])),
      ...Object.fromEntries(Object.entries(LETTER_SOUNDS).map(([word, w]) => [`letter-sounds?word=${word}`, letterSoundsSteps(w)])),
    };
    const seen = new Set<string>();
    for (const [file, text] of Object.entries(files)) {
      for (const [, name, params = '', steps = ''] of renderMarkdown(text).matchAll(/data-demo="(letter-card|scroll-tour|abjad-steps|letter-sounds|ra-name|doubled-letter|swallowed-letter)"(?: data-params="([^"]*)")?[^>]*>(?:<ol class="md-demo-steps">(.*?)<\/ol>\s*)?<\/div>/gs)) {
        const query = new URLSearchParams(params.replaceAll('&amp;', '&'));
        const demo =
          name === 'scroll-tour'
            ? `scroll-tour?tour=${query.get('tour') ?? DEFAULT_SCROLL_TOUR}`
            : name === 'letter-sounds'
              ? `letter-sounds?word=${query.get('word')}`
              : name;
        seen.add(demo);
        expect(steps.match(/<li>/g)?.length ?? 0, `${file}, ${demo}`).toBe(stops[demo]);
      }
    }
    expect([...seen].sort()).toEqual(Object.keys(stops).sort());
  });

  it("give the vowel chart a pronunciation it knows for each of its steps", () => {
    const files = import.meta.glob<string>('../content/**/*.md', { query: '?raw', import: 'default', eager: true });
    let charts = 0;
    for (const [file, text] of Object.entries(files)) {
      for (const [, params = '', steps = ''] of renderMarkdown(text).matchAll(/data-demo="vowel-chart"(?: data-params="([^"]*)")?[^>]*>(?:<ol class="md-demo-steps">(.*?)<\/ol>\s*)?<\/div>/gs)) {
        charts++;
        const given = new URLSearchParams(params.replaceAll('&amp;', '&')).get('pronunciation');
        const count = steps.match(/<li>/g)?.length ?? 0;
        expect(() => stepPronunciations(given ?? undefined, count), file).not.toThrow();
        // Fewer than the steps is fine (the last one carries on); more would never be shown.
        if (given) expect(given.split(',').length, `${file}: no more pronunciations than steps`).toBeLessThanOrEqual(Math.max(count, 1));
      }
    }
    expect(charts, 'a vowel chart in the lessons').toBeGreaterThan(0);
  });

  it('give the sight-reading demo only words it can read letter by letter', () => {
    const files = import.meta.glob<string>('../content/**/*.md', { query: '?raw', import: 'default', eager: true });
    for (const [file, text] of Object.entries(files)) {
      for (const [, params] of renderMarkdown(text).matchAll(/data-demo="sight-reading" data-params="([^"]*)"/g)) {
        const query = new URLSearchParams(params.replaceAll('&amp;', '&'));
        const word = query.get('word');
        if (word && query.get('syllables') === 'yes') expect(demoSyllables(word), `${file}, ${word}`).not.toBeNull();
        else if (word && query.get('full') === 'yes') expect(demoFullLetters(word), `${file}, ${word}`).not.toBeNull();
        else if (word) expect(demoWordItem(word, query.get('vowels') === 'yes'), `${file}, ${word}`).not.toBeNull();
      }
    }
    expect(demoWordItem('הַכּוֹכָבִים')).toBeNull();
    expect(demoWordItem('הַשָּׁמַיִם', true)?.translit).toBe('hashamayim');
    expect(demoWordItem('יַצְלִיחַ', true)?.translit).toBe('yatsliaẖ');
    expect(demoFullLetters('וַיֹּאמֶר')?.map((l) => l.translit)).toEqual(['va', 'yyo', '', 'me', 'r']);
    expect(demoWordItem('שָׁלוֹם', true)).toBeNull();
    expect(demoSyllables('בְּרֵאשִׁית')?.map((s) => s.translit)).toEqual(['be', 're', 'shit']);
    expect(demoSyllables('הַמַּיִם'), 'a doubled letter is in two syllables').toBeNull();
  });

  it('give the syllables and split demos only words they can split', () => {
    const files = import.meta.glob<string>('../content/**/*.md', { query: '?raw', import: 'default', eager: true });
    let demos = 0;
    for (const [file, text] of Object.entries(files)) {
      for (const [, params] of renderMarkdown(text).matchAll(/data-demo="(?:syllables|split)" data-params="([^"]*)"/g)) {
        const word = new URLSearchParams(params.replaceAll('&amp;', '&')).get('word');
        expect(word && demoSplitWord(word), `${file}, ${word}`).toBeTruthy();
        demos++;
      }
    }
    expect(demos, 'a syllables demo in the lessons').toBeGreaterThan(0);
    expect(demoSplitWord('שָׁלוֹם')).toBeNull();
    // The split demo's doubled letter ends one syllable and starts the next, as it's written until it's split.
    const pieces = splitPieces(demoSplitWord('הַמְּאֹרֹת')!);
    expect(pieces.map((s) => s.map((p) => p.half ?? p.whole ?? ''))).toEqual([['', 'first'], [nfc('מְּ')], [''], ['', '']]);
    // A Sheva after a short vowel is silent, as Silent Sheva teaches, even one some readers say.
    expect(demoSplitWord('מַלְכֵי')?.translit).toBe('malkhe');
    expect(demoSplitWord('וַיְבָרֶךְ')?.translit).toBe('vayvarekh');
    expect(demoSplitWord('שֹׁפְטֵי')?.translit).toBe('shofete');
  });

  it('spell the abjad steps\' sentence the same way at every step', () => {
    const words = (f: (l: (typeof ABJAD_SENTENCE)[number][number]) => string) => ABJAD_SENTENCE.map((w) => w.map(f).join('')).join(' ');
    expect(words((l) => l.letter)).toBe('אני אוהב לקרוא ספרים');
    expect(words((l) => l.letter + l.marks)).toBe(nfc('אֲנִי אוֹהֵב לִקְרוֹא סְפָרִים'));
    expect(words((l) => l.bare)).toBe("'ny 'vhv lkrv' sfrym");
    expect(words((l) => l.sound + l.vowel)).toBe('ani ohev likro sefarim');
    // Each letter's transliteration is one Sight Reading takes for it, and a vowel always has a mark to fly up to.
    const table = letterTable(letters);
    for (const l of ABJAD_SENTENCE.flat()) {
      expect(readingsOf(table.get(l.letter)!), l.letter).toContain(l.bare);
      if (l.vowel) expect(l.marks, l.letter).not.toBe('');
    }
  });

  it('give every letter a note, with a link back to its file and section', () => {
    for (const l of courseLetters) {
      expect(l.note?.file).toBe('notes/letters.md');
      expect(l.note?.section).toBe(nfc(l.letter));
    }
  });

  it('give alphabet charts a `letters` parameter, of letters on the chart, and only `play=no` or `sounds=no` besides', () => {
    const charts = contentFiles.flatMap((file) => {
      const doc = copyDoc(file);
      const text = [doc.intro, ...doc.sections.map((sec) => sec.body)].join('\n');
      return [...text.matchAll(/\(demo:alphabet-chart\b([^)]*)\)/g)].map((m) => ({ file, rest: m[1] }));
    });
    expect(charts.length).toBeGreaterThan(0);
    for (const { file, rest } of charts) {
      const where = `src/content/${file}: demo:alphabet-chart${rest}`;
      // Nothing, or a query: `demo:alphabet-charts` or `demo:alphabet-chart/…` would draw nothing.
      expect(rest === '' || rest.startsWith('?'), where).toBe(true);
      const params = new URLSearchParams(rest.slice(1));
      expect([...params.keys()].filter((k) => !['letters', 'play', 'sounds'].includes(k)), where).toEqual([]);
      expect(() => chartMarks(params.get('letters') ?? undefined), where).not.toThrow();
      // Anything but `no` would quietly do nothing: both are on unless turned off.
      for (const key of ['play', 'sounds']) if (params.has(key)) expect(params.get(key), `${where}: ${key}`).toBe('no');
    }
  });
  it('give dagesh letters a `letter` parameter, one a dagesh hardens', () => {
    const demos = contentFiles.flatMap((file) => {
      const doc = copyDoc(file);
      const text = [doc.intro, ...doc.sections.map((sec) => sec.body)].join('\n');
      return [...text.matchAll(/\(demo:dagesh-letter\b([^)]*)\)/g)].map((m) => ({ file, rest: m[1] }));
    });
    expect(demos.length).toBeGreaterThan(0);
    for (const { file, rest } of demos) {
      const where = `src/content/${file}: demo:dagesh-letter${rest}`;
      expect(rest.startsWith('?'), where).toBe(true);
      const params = new URLSearchParams(rest.slice(1));
      expect([...params.keys()], where).toEqual(['letter']);
      expect(HARDENED, where).toContain(nfc(params.get('letter') ?? ''));
    }
  });

  it('give letter trees only a `letters` parameter, of English or Hebrew letters', () => {
    const history = letterHistory(letters);
    const trees = contentFiles.flatMap((file) => {
      const doc = copyDoc(file);
      const text = [doc.intro, ...doc.sections.map((sec) => sec.body)].join('\n');
      return [...text.matchAll(/\(demo:letter-trees\b([^)]*)\)/g)].map((m) => ({ file, rest: m[1] }));
    });
    expect(trees.length).toBeGreaterThan(0);
    for (const { file, rest } of trees) {
      const where = `src/content/${file}: demo:letter-trees${rest}`;
      expect(rest.startsWith('?'), where).toBe(true);
      const params = new URLSearchParams(rest.slice(1));
      expect([...params.keys()].filter((k) => k !== 'letters'), where).toEqual([]);
      expect(treeLetters(params.get('letters') ?? undefined, history).length, where).toBeGreaterThan(0);
    }
  });

  it('give letter sounds a `word` parameter, one with letters and sounds', () => {
    const demos = contentFiles.flatMap((file) => {
      const doc = copyDoc(file);
      const text = [doc.intro, ...doc.sections.map((sec) => sec.body)].join('\n');
      return [...text.matchAll(/\(demo:letter-sounds\b([^)]*)\)/g)].map((m) => ({ file, rest: m[1] }));
    });
    expect(demos.length).toBeGreaterThan(0);
    for (const { file, rest } of demos) {
      const where = `src/content/${file}: demo:letter-sounds${rest}`;
      expect(rest.startsWith('?'), where).toBe(true);
      const params = Object.fromEntries(new URLSearchParams(rest.slice(1)));
      expect(Object.keys(params), where).toEqual(['word']);
      expect(letterSoundsFor(params), where).toBeDefined();
    }
  });

  it('explain every IPA symbol the sound changes demo shows, and nothing else', () => {
    const used = new Set(Object.values(SOUND_HISTORIES).flatMap((w) => w.stages.flatMap((st) => st.sounds.flatMap((so) => symbolKeys(so.ipa)))));
    const explained = new Set(copyDoc('ipa.md').sections.map((sec) => sec.key));
    expect([...used].filter((k) => !explained.has(k)), 'symbols with no note in src/content/ipa.md').toEqual([]);
    expect([...explained].filter((k) => !used.has(k)), 'notes in src/content/ipa.md for symbols no word uses').toEqual([]);
  });

  it('give sound changes a `word` parameter with a history, and a note for each of its times', () => {
    const demos = contentFiles.flatMap((file) => {
      const doc = copyDoc(file);
      const text = [doc.intro, ...doc.sections.map((sec) => sec.body)].join('\n');
      return [...text.matchAll(/\(demo:sound-changes\b([^)]*)\)/g)].map((m) => ({ file, rest: m[1] }));
    });
    expect(demos.length).toBeGreaterThan(0);
    const notes = new Set(copyDoc('sound-changes.md').sections.map((s) => s.key));
    for (const { file, rest } of demos) {
      const where = `src/content/${file}: demo:sound-changes${rest}`;
      expect(rest === '' || rest.startsWith('?'), where).toBe(true);
      const params = Object.fromEntries(new URLSearchParams(rest.slice(1)));
      expect(Object.keys(params).filter((k) => k !== 'word'), where).toEqual([]);
      const word = soundHistoryFor(params);
      expect(word, where).toBeDefined();
      for (const stage of word!.stages) expect(notes.has(noteKey(word!, stage.id)), `${where}: no note for ${stage.id}`).toBe(true);
    }
  });
});
