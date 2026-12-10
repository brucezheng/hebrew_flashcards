import { describe, expect, it } from 'vitest';
import { copySections } from '../copy/content';
import { letters } from '../data/alphabet';
import { SCRIPTS, scriptLabel, type ScriptId } from '../data/letterHistory';
import { PALEO_HEBREW_GLYPHS } from '../data/paleoHebrewGlyphs';
import { PHOENICIAN_GLYPHS } from '../data/phoenicianGlyphs';
import { SCROLL_HEBREW_GLYPHS } from '../data/scrollHebrewGlyphs';
import { ALPHABET } from './chart';
import { ancestry, closest, family, familyKey, kinship, letterHistory, treeLetters, type Relative } from './letterHistory';

const history = letterHistory(letters);
const { byId, scripts } = history;
const get = (script: ScriptId, key: string) => {
  const l = byId.get(`${script}:${key}`);
  if (!l) throw new Error(`no ${script}:${key}`);
  return l;
};
const glyphs = (relatives: Relative[]) => relatives.map((r) => r.letter.glyph).join('');

describe('letter history data', () => {
  it('has every alphabet, each letter once', () => {
    expect(scripts.egyptian).toHaveLength(22);
    expect(scripts.phoenician.map((l) => l.glyph).join('')).toBe(ALPHABET.join(''));
    expect(scripts['paleo-hebrew'].map((l) => l.glyph).join('')).toBe(ALPHABET.join(''));
    // Unicode's Imperial Aramaic letters, Aleph to Taw.
    expect(scripts.aramaic.map((l) => l.glyph!.codePointAt(0))).toEqual(ALPHABET.map((_, i) => 0x10840 + i));
    expect(scripts.hebrew.map((l) => l.glyph).join('')).toBe(ALPHABET.join(''));
    expect(scripts.greek.map((l) => l.glyph).join('')).toBe('ΑΒΓΔΕϜΖΗΘΙΚΛΜΝΞΟΠϺϘΡΣΤΥΦΧΨΩ');
    expect(scripts.latin.map((l) => l.glyph).join('')).toBe('ABCDEFGHIKLMNOPQRSTVXYZ');
    expect(scripts.english.map((l) => l.glyph).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    const ids = SCRIPTS.flatMap((s) => scripts[s.id].map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('traces every letter back without a gap or a loop', () => {
    for (const s of SCRIPTS) for (const l of scripts[s.id]) expect(() => ancestry(l, byId)).not.toThrow();
  });

  it('comes from the alphabet above it in the tree (or its own, for Latin and English letters made later)', () => {
    const parent = new Map(SCRIPTS.map((s) => [s.id, s.parent]));
    for (const s of SCRIPTS) {
      for (const l of scripts[s.id]) {
        if (!l.from) continue;
        const from = byId.get(l.from)!.script;
        expect([parent.get(s.id), s.id]).toContain(from);
      }
    }
  });

  it('writes every Phoenician sound with one letter, for the Phoenician chart', () => {
    expect(scripts.phoenician.map((l) => l.romanized).join(' ')).toBe('ʾ b g d h w z ḥ ṭ y k l m n s ʿ p ṣ q r š t');
  });

  it('draws every Phoenician and Paleo-Hebrew letter, and every Hebrew letter of the scrolls', () => {
    for (const l of scripts.phoenician) expect(PHOENICIAN_GLYPHS[l.glyph!], l.name).toBeDefined();
    for (const l of scripts['paleo-hebrew']) expect(PALEO_HEBREW_GLYPHS[l.glyph!], l.name).toBeDefined();
    for (const l of scripts['scroll-hebrew']) expect(SCROLL_HEBREW_GLYPHS[l.glyph!], l.name).toBeDefined();
  });

  it('names Hebrew letters as the lessons do', () => {
    expect(get('hebrew', 'א')).toMatchObject({ name: 'Alef', sound: 'silent' });
    expect(get('hebrew', 'ב')).toMatchObject({ name: 'Bet', sound: 'b/v' });
    expect(get('hebrew', 'ת').name).toBe('Tav');
  });

  it('names the Hebrew of the scrolls just as it names Hebrew today, and tells the two apart by date', () => {
    const facts = (script: 'scroll-hebrew' | 'hebrew') => scripts[script].map((l) => [l.name, l.sound]);
    expect(facts('scroll-hebrew')).toEqual(facts('hebrew'));
    const label = (id: string) => scriptLabel(SCRIPTS.find((s) => s.id === id)!);
    expect(label('scroll-hebrew')).toBe('Hebrew, c. 1 CE');
    expect(label('hebrew')).toBe('Hebrew, today');
    expect(label('aramaic')).toBe('Aramaic');
    expect(label('english')).toBe('English');
  });

  it('names Paleo-Hebrew and Aramaic letters the same way, with the Phoenician sounds', () => {
    for (const script of ['paleo-hebrew', 'aramaic'] as const) {
      expect(scripts[script].map((l) => l.name)).toEqual(scripts.hebrew.map((l) => l.name));
      expect(scripts[script].every((l) => l.sound)).toBe(true);
      expect(get(script, 'ב').sound).toBe('b');
      expect(get(script, 'ו').sound).toBe('w');
      expect(get(script, 'ש').sound).toBe('sh or s');
    }
  });

  it('brings Hebrew from Aramaic, by way of the scrolls, and Paleo-Hebrew and Aramaic from Phoenician', () => {
    expect(ancestry(get('hebrew', 'ש'), byId).map((l) => l.script)).toEqual(['hebrew', 'scroll-hebrew', 'aramaic', 'phoenician', 'egyptian']);
    expect(ancestry(get('paleo-hebrew', 'ש'), byId).map((l) => l.script)).toEqual(['paleo-hebrew', 'phoenician', 'egyptian']);
  });
});

describe('closest', () => {
  it('finds what a letter became, across the tree', () => {
    expect(closest(get('hebrew', 'א'), scripts.english, byId)?.glyph).toBe('A');
    expect(closest(get('english', 'A'), scripts.hebrew, byId)?.glyph).toBe('א');
    expect(closest(get('hebrew', 'ה'), scripts.english, byId)?.glyph).toBe('E');
    expect(closest(get('hebrew', 'ח'), scripts.english, byId)?.glyph).toBe('H');
    expect(closest(get('phoenician', 'ע'), scripts.greek, byId)?.glyph).toBe('Ο');
    expect(closest(get('paleo-hebrew', 'י'), scripts.hebrew, byId)?.id).toBe('hebrew:י');
    expect(closest(get('hebrew', 'ע'), scripts.aramaic, byId)?.id).toBe('aramaic:ע');
  });

  it('picks the nearer of two relatives', () => {
    // F comes from Digamma; V comes from Upsilon. Both are Waw's.
    expect(closest(get('english', 'F'), scripts.greek, byId)?.glyph).toBe('Ϝ');
    expect(closest(get('english', 'V'), scripts.greek, byId)?.glyph).toBe('Υ');
    // G was made from C, so it is Gamma's too.
    expect(closest(get('english', 'G'), scripts.greek, byId)?.glyph).toBe('Γ');
    expect(closest(get('greek', 'Γ'), scripts.english, byId)?.glyph).toBe('C');
  });

  it('finds nothing for a letter with no relative there', () => {
    expect(closest(get('english', 'X'), scripts.hebrew, byId)).toBeUndefined();
    expect(closest(get('hebrew', 'ט'), scripts.english, byId)).toBeUndefined();
  });

  it('counts the steps to a shared ancestor', () => {
    expect(kinship(get('english', 'A'), get('english', 'A'), byId)).toBe(0);
    expect(kinship(get('greek', 'Α'), get('latin', 'A'), byId)).toBe(1);
    expect(kinship(get('greek', 'Α'), get('english', 'A'), byId)).toBe(2);
    expect(kinship(get('aramaic', 'א'), get('greek', 'Α'), byId)).toBe(2);
    // Up through the scrolls and Aramaic to Phoenician, then down to Greek.
    expect(kinship(get('hebrew', 'א'), get('greek', 'Α'), byId)).toBe(4);
    // Cousins: Paleo-Hebrew is a sibling of Aramaic, not a parent of Hebrew.
    expect(kinship(get('paleo-hebrew', 'א'), get('hebrew', 'א'), byId)).toBe(4);
    expect(kinship(get('english', 'X'), get('hebrew', 'א'), byId)).toBeNull();
  });
});

describe('family', () => {
  it("is every letter that shares an ancestor, marking the ones in the letter's own line", () => {
    const waw = family(get('hebrew', 'ו'), history);
    expect(glyphs(waw.english)).toBe('FUVWY');
    expect(glyphs(waw.latin)).toBe('FVY');
    // Latin I and V stood for two sounds each; no other Latin letter gives a sound.
    expect(scripts.latin.filter((l) => l.sound).map((l) => `${l.glyph}: ${l.sound}`)).toEqual(['I: i or y', 'V: u or w']);
    expect(waw.english.every((r) => !r.direct)).toBe(true);
    expect(waw.aramaic.map((r) => r.direct)).toEqual([true]);
    expect(waw['paleo-hebrew'].map((r) => r.direct)).toEqual([false]);
    const v = family(get('english', 'V'), history);
    expect(v.english.filter((r) => r.direct).map((r) => r.letter.glyph)).toEqual(['U', 'V', 'W']);
    expect(v.greek.find((r) => r.letter.glyph === 'Υ')?.direct).toBe(true);
    expect(v.greek.find((r) => r.letter.glyph === 'Ϝ')?.direct).toBe(false);
  });

  it('is keyed for its story by the Hebrew letter, or the Greek letter for one Greek added', () => {
    expect(familyKey(get('english', 'A'), byId)).toBe('א');
    expect(familyKey(get('paleo-hebrew', 'י'), byId)).toBe('י');
    expect(familyKey(get('aramaic', 'י'), byId)).toBe('י');
    expect(familyKey(get('greek', 'Ω'), byId)).toBe('ע');
    expect(familyKey(get('english', 'X'), byId)).toBe('Χ');
  });
});

describe('treeLetters', () => {
  const history = letterHistory(letters);

  it('finds the English letters given, in order, in either case', () => {
    expect(treeLetters('AEiou', history).map((l) => l.id)).toEqual(
      ['A', 'E', 'I', 'O', 'U'].map((k) => `english:${k}`),
    );
  });

  it('finds Hebrew letters too, mixed with English ones', () => {
    expect(treeLetters('ו', history).map((l) => l.id)).toEqual(['hebrew:ו']);
    expect(treeLetters('Uו', history).map((l) => l.id)).toEqual(['english:U', 'hebrew:ו']);
  });

  it('gives nothing for no letters, and throws on anything that is not an English or Hebrew letter', () => {
    expect(treeLetters(undefined, history)).toEqual([]);
    expect(() => treeLetters('A1', history)).toThrow();
    expect(() => treeLetters('Ω', history)).toThrow();
    expect(() => treeLetters('ך', history)).toThrow();
  });
});

describe('src/content/letter-history.md', () => {
  const headings = copySections('letter-history.md').map((c) => c.section);
  const keys = new Set(SCRIPTS.flatMap((s) => scripts[s.id].map((l) => familyKey(l, byId))));

  it('has a section for every alphabet', () => {
    for (const s of SCRIPTS) expect(headings).toContain(s.id);
  });

  it('heads every other section with a letter family', () => {
    const scriptIds = new Set<string>(SCRIPTS.map((s) => s.id));
    for (const h of headings) if (!scriptIds.has(h!)) expect(keys, `## ${h}`).toContain(h);
  });
});
