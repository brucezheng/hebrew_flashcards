import { Marked } from 'marked';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

const marked = new Marked({
  gfm: true,
  async: false,
  renderer: {
    // Copy is Markdown only: raw HTML in it is shown as text, never inserted into the page.
    html({ text }) {
      return escapeHtml(text);
    },
  },
});

// A run of Hebrew words: letters and points, with spaces or maqaf between them.
const HEBREW_RUN = /[֑-״יִ-ﭏ]+(?:[ ־][֑-״יִ-ﭏ]+)*/g;

/**
 * Markdown → HTML. Hebrew in the text is set in the Hebrew font, right to left.
 * `inline`: one line of text, with no paragraph around it.
 */
export function renderMarkdown(text: string, inline = false): string {
  const html = (inline ? marked.parseInline(text) : marked.parse(text)) as string;
  // Odd parts are tags: wrap Hebrew only in the text between them.
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => (i % 2 ? part : part.replace(HEBREW_RUN, (run) => `<span lang="he" dir="rtl" class="he inline-he">${run}</span>`)))
    .join('');
}
