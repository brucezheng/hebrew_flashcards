import { Marked } from 'marked';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * An image linked as `demo:name` is a demo drawn by the app (see components/demos.tsx).
 * `demo:name?key=value` passes it parameters, like `demo:alphabet-chart?letters=כלמנ`.
 */
const DEMO = /^demo:([a-z0-9-]+)(?:\?(.*))?$/;

const marked = new Marked({
  gfm: true,
  async: false,
  renderer: {
    // Copy is Markdown only: raw HTML in it is shown as text, never inserted into the page.
    html({ text }) {
      return escapeHtml(text);
    },
    // A paragraph that is only `![What it shows](demo:name)` becomes an empty slot
    // the app fills with that demo; its alt text describes it for screen readers.
    paragraph({ tokens }) {
      const image = tokens.length === 1 && tokens[0].type === 'image' ? tokens[0] : undefined;
      const [, name, params] = (image && DEMO.exec(image.href)) || [];
      if (!image || !name) return false;
      const data = params ? ` data-params="${escapeHtml(params)}"` : '';
      return `<div class="md-demo" data-demo="${name}"${data} data-alt="${escapeHtml(image.text)}"></div>\n`;
    },
  },
});

// A run of Hebrew words: letters and points, with spaces or maqaf between them.
const HEBREW_RUN = /[֑-״יִ-ﭏ]+(?:[ ־][֑-״יִ-ﭏ]+)*/g;

/** Markdown → HTML. Hebrew in the text is set in the Hebrew font, right to left. */
export function renderMarkdown(text: string): string {
  const html = marked.parse(text) as string;
  // Odd parts are tags: wrap Hebrew only in the text between them.
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => (i % 2 ? part : part.replace(HEBREW_RUN, (run) => `<span lang="he" dir="rtl" class="he inline-he">${run}</span>`)))
    .join('');
}
