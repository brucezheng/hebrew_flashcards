// The format of copy files in src/content/. Shared by the app (reading) and the
// dev server (writing), so it has no browser or Node dependencies.
//
//   # Title                  ← optional, first line
//
//   Text before the first section (the "intro").
//
//   ## key                   ← a section; the key is the heading text
//
//   Section text, in Markdown.
//
// Copy can use any Markdown except # and ## headings, which mark the title and
// sections. Use ### or smaller inside copy.

export interface CopySection {
  key: string;
  body: string;
}

export interface CopyDoc {
  title: string;
  /** Text before the first section. */
  intro: string;
  sections: CopySection[];
}

export class CopyFormatError extends Error {}

const TITLE = /^# +(.*\S)\s*$/;
const SECTION = /^## +(.*\S)\s*$/;

const lines = (src: string) => src.replace(/\r\n?/g, '\n').split('\n');
const key = (s: string) => s.normalize('NFC');

/** Line index of the title, if the first non-blank line is one. */
function titleLine(ls: string[]): number {
  const first = ls.findIndex((l) => l.trim() !== '');
  return first >= 0 && TITLE.test(ls[first]) ? first : -1;
}

export function parseCopyDoc(src: string): CopyDoc {
  const ls = lines(src);
  const t = titleLine(ls);
  const intro: string[] = [];
  const sections: { key: string; body: string[] }[] = [];
  let current = intro;
  ls.forEach((line, i) => {
    if (i <= t) return;
    const m = SECTION.exec(line);
    if (m) {
      const section = { key: key(m[1]), body: [] as string[] };
      sections.push(section);
      current = section.body;
    } else {
      current.push(line);
    }
  });
  return {
    title: t >= 0 ? TITLE.exec(ls[t])![1] : '',
    intro: intro.join('\n').trim(),
    sections: sections.map((s) => ({ key: s.key, body: s.body.join('\n').trim() })),
  };
}

/** Problems that would make `text` break the file's structure, or null if it's fine. */
export function copyTextProblem(text: string): string | null {
  return /^#{1,2}( |$)/m.test(text)
    ? 'Use ### or smaller for headings in copy: # and ## mark the title and the sections of the file.'
    : null;
}

/** Problems with `name` as a new title or section heading, or null if it's fine. */
export function headingProblem(name: string): string | null {
  if (!name.trim()) return 'A heading needs some text.';
  if (/[\r\n]/.test(name)) return 'A heading is one line.';
  if (name.trim().startsWith('#')) return "Leave out the #: it's added for you.";
  return null;
}

/**
 * Rename one section (or the file's "# Title", when `section` is null), leaving
 * the rest of the file exactly as it was. A file with no title gets one.
 */
export function renameCopySection(src: string, section: string | null, name: string): string {
  const problem = headingProblem(name);
  if (problem) throw new CopyFormatError(problem);
  const heading = name.trim();
  const ls = lines(src);
  if (section === null) {
    const t = titleLine(ls);
    if (t < 0) return `# ${heading}\n\n${src.replace(/^\s*/, '')}`;
    ls[t] = `# ${heading}`;
  } else {
    const keyOf = (l: string) => {
      const m = SECTION.exec(l);
      return m ? key(m[1]) : undefined;
    };
    const at = ls.findIndex((l) => keyOf(l) === key(section));
    if (at < 0) throw new CopyFormatError(`There's no "## ${section}" to rename`);
    if (ls.some((l, i) => i !== at && keyOf(l) === key(heading))) {
      throw new CopyFormatError(`There's already a "## ${heading}" in this file: give each its own heading.`);
    }
    ls[at] = `## ${heading}`;
  }
  return ls.join('\n');
}

/**
 * Replace the text of one section (or of the intro, when `section` is null),
 * leaving the rest of the file exactly as it was. A section that doesn't exist
 * yet is added at the end of the file.
 */
export function setCopyText(src: string, section: string | null, text: string): string {
  const problem = copyTextProblem(text);
  if (problem) throw new CopyFormatError(problem);
  const ls = lines(src);
  const isSection = (l: string) => SECTION.test(l);
  let start: number;
  if (section === null) {
    start = titleLine(ls) + 1; // 0 when there is no title
  } else {
    const heading = ls.findIndex((l) => isSection(l) && key(SECTION.exec(l)![1]) === key(section));
    if (heading < 0) {
      const body = text.replace(/\r\n?/g, '\n').trim();
      return `${src.replace(/\s*$/, '')}\n\n## ${section}\n${body ? `\n${body}\n` : ''}`;
    }
    start = heading + 1;
  }
  let end = ls.findIndex((l, i) => i >= start && isSection(l));
  if (end < 0) end = ls.length;

  const body = text.replace(/\r\n?/g, '\n').trim();
  const atEnd = end === ls.length;
  const before = start > 0 ? [''] : []; // blank line after a heading
  const replacement = [...before, ...(body ? body.split('\n') : []), ...(atEnd ? [] : [''])];
  const out = [...ls.slice(0, start), ...replacement, ...ls.slice(end)].join('\n');
  return out.endsWith('\n') ? out : `${out}\n`;
}
