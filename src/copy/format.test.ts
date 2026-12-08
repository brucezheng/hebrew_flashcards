import { describe, expect, it } from 'vitest';
import { CopyFormatError, copyTextProblem, headingProblem, parseCopyDoc, renameCopySection, setCopyText } from './format';

const FILE = `# Alef to He

First paragraph.

Second paragraph.

## א

Alef tip.

## בּ

Bet tip, line one.
Line two.
`;

describe('parseCopyDoc', () => {
  it('reads the title, the intro and each section', () => {
    expect(parseCopyDoc(FILE)).toEqual({
      title: 'Alef to He',
      intro: 'First paragraph.\n\nSecond paragraph.',
      sections: [
        { key: 'א', body: 'Alef tip.' },
        { key: 'בּ'.normalize('NFC'), body: 'Bet tip, line one.\nLine two.' },
      ],
    });
  });

  it('works without a title, and with Windows line endings', () => {
    const doc = parseCopyDoc('Intro.\r\n\r\n## key\r\n\r\nBody.\r\n');
    expect(doc).toEqual({ title: '', intro: 'Intro.', sections: [{ key: 'key', body: 'Body.' }] });
  });

  it('keeps ### headings inside a section', () => {
    expect(parseCopyDoc('## a\n\n### Sub\n\nText').sections).toEqual([{ key: 'a', body: '### Sub\n\nText' }]);
  });
});

describe('setCopyText', () => {
  it('replaces one section and leaves every other line as it was', () => {
    const out = setCopyText(FILE, 'א', 'New **alef** tip.');
    expect(out).toBe(FILE.replace('Alef tip.', 'New **alef** tip.'));
  });

  it('finds a section whatever order its marks were typed in', () => {
    const bet = 'ב' + 'ּ'; // bet + dagesh, as typed
    expect(setCopyText(FILE, bet, 'X')).toContain('## בּ\n\nX\n');
  });

  it('replaces the last section and the intro', () => {
    expect(setCopyText(FILE, 'בּ', 'Last.')).toBe(FILE.replace('Bet tip, line one.\nLine two.\n', 'Last.\n'));
    expect(setCopyText(FILE, null, 'One intro.')).toBe(
      FILE.replace('First paragraph.\n\nSecond paragraph.', 'One intro.'),
    );
  });

  it('round-trips: what is written is what is read back', () => {
    const text = 'A list:\n\n- one\n- two\n\n### Heading\n\nEnd.';
    const doc = parseCopyDoc(setCopyText(FILE, 'א', text));
    expect(doc.sections[0].body).toBe(text);
    expect(doc.sections[1].body).toBe('Bet tip, line one.\nLine two.');
  });

  it('refuses text that would break the file, and unknown sections', () => {
    expect(copyTextProblem('## Not allowed')).not.toBeNull();
    expect(copyTextProblem('# Not allowed')).not.toBeNull();
    expect(copyTextProblem('### Allowed\nAnd a #hashtag')).toBeNull();
    expect(() => setCopyText(FILE, 'א', 'Text\n## Oops')).toThrow(CopyFormatError);
  });

  it('adds a section that does not exist yet at the end of the file', () => {
    const out = setCopyText(FILE, 'Complete', 'Well **done**.');
    expect(out).toBe(`${FILE}\n## Complete\n\nWell **done**.\n`);
    expect(parseCopyDoc(out).sections.at(-1)).toEqual({ key: 'Complete', body: 'Well **done**.' });
  });
});

describe('renameCopySection', () => {
  it('renames one section and leaves every other line as it was', () => {
    expect(renameCopySection(FILE, 'א', ' Alef ')).toBe(FILE.replace('## א', '## Alef'));
  });

  it('finds a section whatever order its marks were typed in', () => {
    expect(renameCopySection(FILE, 'בּ', 'Bet')).toBe(FILE.replace('## בּ', '## Bet'));
  });

  it('renames the title, and gives a file with no title one', () => {
    expect(renameCopySection(FILE, null, 'Alef to Vav')).toBe(FILE.replace('# Alef to He', '# Alef to Vav'));
    expect(renameCopySection('Intro.\n\n## A\n\nText.\n', null, 'Title')).toBe('# Title\n\nIntro.\n\n## A\n\nText.\n');
  });

  it('refuses a heading that would break the file, a repeated one and unknown sections', () => {
    expect(headingProblem('')).not.toBeNull();
    expect(headingProblem('Two\nlines')).not.toBeNull();
    expect(headingProblem('## Hashes')).not.toBeNull();
    expect(headingProblem('Fine: a heading')).toBeNull();
    expect(() => renameCopySection(FILE, 'א', 'בּ')).toThrow(CopyFormatError);
    expect(() => renameCopySection(FILE, 'ג', 'Gimel')).toThrow(CopyFormatError);
    expect(renameCopySection(FILE, 'א', 'א')).toBe(FILE);
  });
});
