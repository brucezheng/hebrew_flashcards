import { Marked, type Token, type Tokens } from 'marked';
import { isTranslitSound } from './translit';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * An image linked as `demo:name` is a demo drawn by the app (see components/demos.tsx).
 * `demo:name?key=value` passes it parameters, like `demo:alphabet-chart?letters=כלמנ`.
 */
const DEMO = /^demo:([a-z0-9-]+)(?:\?(.*))?$/;

/**
 * The demos that take steps: a numbered list written straight after one of these
 * goes inside its slot, and the demo shows it. After any other demo, a numbered
 * list stays an ordinary list, since that demo wouldn't show it.
 */
export const DEMOS_WITH_STEPS: ReadonlySet<string> = new Set(['letter-card', 'scroll-tour', 'abjad-steps', 'letter-sounds', 'ra-name', 'vowel-chart', 'doubled-letter', 'swallowed-letter']);

/** A demo's paragraph, with the numbered list written straight after it, if there is one. */
type DemoParagraph = Tokens.Paragraph & { steps?: Tokens.List };

/**
 * Where an image in copy is served from. Lesson files link pictures as
 * `images/name.png`, relative to the site, not to the page: every screen has its
 * own address now (/lessons/welcome/2), so a relative path would be looked up
 * under it. Links with a scheme (https:, data:) or a leading slash stay as written.
 */
export function imageSrc(href: string, base: string = import.meta.env.BASE_URL): string {
  if (/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href)) return href;
  return `${base.endsWith('/') ? base : `${base}/`}${href.replace(/^\.\//, '')}`;
}

const demoName = (token: Token | undefined): string | undefined => {
  if (token?.type !== 'paragraph') return undefined;
  const [image, ...rest] = (token as Tokens.Paragraph).tokens;
  return image?.type === 'image' && rest.length === 0 ? DEMO.exec((image as Tokens.Image).href)?.[1] : undefined;
};

const marked = new Marked({
  gfm: true,
  async: false,
  hooks: {
    // A numbered list straight after a demo that takes steps is its steps (a tour's
    // explanations): it goes inside the demo's slot instead of after it.
    processAllTokens(tokens) {
      const out: Token[] = [];
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        out.push(token);
        const gap = tokens[i + 1]?.type === 'space' ? 1 : 0;
        const list = tokens[i + 1 + gap];
        if (DEMOS_WITH_STEPS.has(demoName(token) ?? '') && list?.type === 'list' && (list as Tokens.List).ordered) {
          (token as DemoParagraph).steps = list as Tokens.List;
          i += 1 + gap;
        }
      }
      return out;
    },
  },
  renderer: {
    // Copy is Markdown only: raw HTML in it is shown as text, never inserted into the page.
    html({ text }) {
      return escapeHtml(text);
    },
    // `Backticks` in copy are always a transliteration (docs/FORMATTING.md), so they're
    // styled as one, not as code. A single sound (`'`, `kh`) is boxed, as on the cards.
    codespan({ text }) {
      // A word split into syllables (`be-re-shit`) stays on one line: broken at a hyphen, it looks like a word that ran out of room.
      const kind = isTranslitSound(text) ? 'md-translit translit-symbol' : /^[^\s-]+(-[^\s-]+)+$/.test(text) ? 'md-translit translit-split' : 'md-translit';
      return `<span class="${kind}">${escapeHtml(text)}</span>`;
    },
    image({ href, title, text }) {
      const titled = title ? ` title="${escapeHtml(title)}"` : '';
      return `<img src="${escapeHtml(imageSrc(href))}" alt="${escapeHtml(text)}"${titled}>`;
    },
    // A paragraph that is only `![What it shows](demo:name)` becomes an empty slot
    // the app fills with that demo; its alt text describes it for screen readers.
    // Its parameters (`demo:name?key=value`) go on the slot too, and its steps, if
    // it has any, are a list inside it (hidden once the demo is drawn).
    paragraph(token: DemoParagraph) {
      const name = demoName(token);
      if (!name) return false;
      const image = token.tokens[0] as Tokens.Image;
      const params = DEMO.exec(image.href)?.[2];
      const data = params ? ` data-params="${escapeHtml(params)}"` : '';
      const steps = token.steps ? this.list(token.steps).replace(/^<ol/, '<ol class="md-demo-steps"') : '';
      return `<div class="md-demo" data-demo="${name}"${data} data-alt="${escapeHtml(image.text)}">${steps}</div>\n`;
    },
  },
});

/** Words split into syllables, one demo straight after another: in one row, side by side where there's room. */
const SYLLABLE_DEMOS = /(?:<div class="md-demo" data-demo="syllables"[^>]*><\/div>\n){2,}/g;

// A run of Hebrew words: letters and points, with spaces or maqaf between them.
const HEBREW_RUN = /[֑-״יִ-ﭏ]+(?:[ ־][֑-״יִ-ﭏ]+)*/g;

/** Markdown → HTML. Hebrew in the text is set in the Hebrew font, right to left. */
export function renderMarkdown(text: string): string {
  const html = (marked.parse(text) as string).replace(SYLLABLE_DEMOS, (demos) => `<div class="md-demo-row">\n${demos}</div>\n`);
  // Odd parts are tags: wrap Hebrew only in the text between them.
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => (i % 2 ? part : part.replace(HEBREW_RUN, (run) => `<span lang="he" dir="rtl" class="he inline-he">${run}</span>`)))
    .join('');
}
