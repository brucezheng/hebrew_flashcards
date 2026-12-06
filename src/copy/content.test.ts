import { describe, expect, it } from 'vitest';
import { letters, vowels } from '../data/alphabet';
import { nouns } from '../data/nouns';
import { suffixedNouns } from '../data/suffixes';
import { chartMarks } from '../engine/chart';
import { UI_KEYS, copyDoc, ui } from './content';

const nfc = (s: string) => s.normalize('NFC');
const contentFiles = Object.keys(import.meta.glob('../content/**/*.md')).map((p) => p.replace('../content/', ''));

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
    check('notes/letters.md', letters.map((l) => l.letter));
    check('notes/vowels.md', vowels.map((v) => v.name));
    check('notes/nouns.md', nouns.map((n) => n.lemma));
    check('notes/possessive.md', suffixedNouns.map((n) => n.lemma));
  });

  it('give every letter a note, with a link back to its file and section', () => {
    for (const l of letters) {
      expect(l.note?.file).toBe('notes/letters.md');
      expect(l.note?.section).toBe(nfc(l.letter));
    }
  });

  it('give alphabet charts only a `letters` parameter, of letters on the chart', () => {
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
      expect([...params.keys()].filter((k) => k !== 'letters'), where).toEqual([]);
      expect(() => chartMarks(params.get('letters') ?? undefined), where).not.toThrow();
    }
  });
});
