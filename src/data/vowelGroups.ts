// How grammar books sort the vowel marks, for the Vowel Marks lesson's
// `vowel-groups` demo: by quality, the vowel each one is a kind of (a, e, i,
// o, u), and by length (long, short, or extra-short).
//
// Length here is the grammar books' label, not how long the vowel sounded:
// in the Tiberian pronunciation a vowel's length came from where it stood in
// the word (stress, an open syllable), not from its mark. The labels still
// matter, because they say how a vowel behaves: a "long" vowel can shrink to
// Shewa when a suffix moves the stress (דָּבָר davar, דְּבַר devar). The one
// place the marks do write length is Shewa and the hateph vowels, which are
// extra-short. Hireq is short here: it's long only with a Yod after it (ִי),
// a vowel letter, which this chart leaves out. Qamets is long here, as Qamets
// gadol; as Qamets hatuf (a short o) it's an exception the lesson covers later.

export const QUALITIES = ['a', 'e', 'i', 'o', 'u', 'none'] as const;
export type Quality = (typeof QUALITIES)[number];

export const LENGTHS = ['long', 'short', 'reduced'] as const;
export type Length = (typeof LENGTHS)[number];

/** Each vowel mark's quality and length, by its name in alphabet.ts. Shewa has no quality of its own. */
export const VOWEL_GROUPS: Record<string, { quality: Quality; length: Length }> = {
  Qamets: { quality: 'a', length: 'long' },
  Patah: { quality: 'a', length: 'short' },
  'Hateph patah': { quality: 'a', length: 'reduced' },
  Tsere: { quality: 'e', length: 'long' },
  Segol: { quality: 'e', length: 'short' },
  'Hateph segol': { quality: 'e', length: 'reduced' },
  Hireq: { quality: 'i', length: 'short' },
  Holem: { quality: 'o', length: 'long' },
  'Hateph qamets': { quality: 'o', length: 'reduced' },
  Qibbuts: { quality: 'u', length: 'short' },
  Shewa: { quality: 'none', length: 'reduced' },
};

export interface GroupLayout {
  /** Each vowel mark's place in the grid, by name: 1-based row and column, counting the label row and column. */
  cells: Record<string, { row: number; col: number }>;
  /** The quality labels down the left (column 1), with their rows, when sorting by quality. */
  rows: { quality: Quality; row: number }[];
  /** The length labels across the top (row 1), with their columns, when sorting by length. */
  cols: { length: Length; col: number }[];
  /** How many columns of vowel marks, not counting the label column. */
  width: number;
}

/** How many vowel marks to a row when they're not sorted at all. */
const UNSORTED_WIDTH = 6;

/**
 * Where each vowel mark goes, sorted by quality (a row each), by length (a
 * column each), by both (a table), or by neither (rows of six, in the order
 * given). Sorted one way, each row or column is in the other's order, so
 * turning the second one on only slides them sideways or down.
 */
export function groupLayout(names: readonly string[], { quality, length }: { quality: boolean; length: boolean }): GroupLayout {
  const group = (name: string) => VOWEL_GROUPS[name];
  const byOrder = (a: string, b: string) =>
    QUALITIES.indexOf(group(a).quality) - QUALITIES.indexOf(group(b).quality) ||
    LENGTHS.indexOf(group(a).length) - LENGTHS.indexOf(group(b).length);
  const sorted = [...names].sort(byOrder);
  const top = length ? 1 : 0; // the label row
  const left = quality ? 1 : 0; // the label column
  const cells: GroupLayout['cells'] = {};

  if (!quality && !length) {
    names.forEach((name, i) => (cells[name] = { row: Math.floor(i / UNSORTED_WIDTH) + 1, col: (i % UNSORTED_WIDTH) + 1 }));
    return { cells, rows: [], cols: [], width: Math.min(UNSORTED_WIDTH, names.length) };
  }

  const qualities = QUALITIES.filter((q) => sorted.some((n) => group(n).quality === q));
  const lengths = LENGTHS.filter((l) => sorted.some((n) => group(n).length === l));
  const rowOf = (q: Quality) => qualities.indexOf(q) + 1 + top;
  const colOf = (l: Length) => lengths.indexOf(l) + 1 + left;
  let width = lengths.length;

  if (quality && length) {
    for (const name of sorted) cells[name] = { row: rowOf(group(name).quality), col: colOf(group(name).length) };
  } else if (quality) {
    // Each quality's row, packed from the left.
    const filled = new Map<Quality, number>();
    for (const name of sorted) {
      const q = group(name).quality;
      const n = (filled.get(q) ?? 0) + 1;
      filled.set(q, n);
      cells[name] = { row: rowOf(q), col: n + left };
    }
    width = Math.max(...filled.values());
  } else {
    // Each length's column, packed from the top.
    const filled = new Map<Length, number>();
    for (const name of sorted) {
      const l = group(name).length;
      const n = (filled.get(l) ?? 0) + 1;
      filled.set(l, n);
      cells[name] = { row: n + top, col: colOf(l) };
    }
  }

  return {
    cells,
    rows: quality ? qualities.map((q) => ({ quality: q, row: rowOf(q) })) : [],
    cols: length ? lengths.map((l) => ({ length: l, col: colOf(l) })) : [],
    width,
  };
}
