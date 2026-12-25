import { describe, expect, it } from 'vitest';
import { imageSrc, renderMarkdown } from './render';

describe('renderMarkdown', () => {
  it('renders Markdown', () => {
    expect(renderMarkdown('**Bold** and *italic*.\n\nSecond.')).toBe(
      '<p><strong>Bold</strong> and <em>italic</em>.</p>\n<p>Second.</p>\n',
    );
  });

  it('sets Hebrew in the Hebrew font, including inside formatting', () => {
    const html = renderMarkdown('Bet **בֵּית** means "house" (בַּיִת).');
    expect(html).toContain('<strong><span lang="he" dir="rtl" class="he inline-he">בֵּית</span></strong>');
    expect(html).toContain('(<span lang="he" dir="rtl" class="he inline-he">בַּיִת</span>)');
  });

  it('keeps a run of Hebrew words together, and never touches tags', () => {
    const html = renderMarkdown('[כ מ נ](https://example.org/כ)');
    expect(html).toContain('href="https://example.org/%D7%9B"');
    expect(html).toContain('>כ מ נ</span></a>');
  });

  it('shows `backticks` as a transliteration, boxing a single sound', () => {
    expect(renderMarkdown('`yom` and `av` and `kh` and `\'`')).toBe(
      '<p><span class="md-translit">yom</span> and <span class="md-translit">av</span> and <span class="md-translit translit-symbol">kh</span> and <span class="md-translit translit-symbol">&#39;</span></p>\n',
    );
    expect(renderMarkdown('`be-re-shit`')).toContain('<span class="md-translit translit-split">be-re-shit</span>');
  });

  it('shows raw HTML as text instead of inserting it', () => {
    const html = renderMarkdown('Hi <script>alert(1)</script> <b>x</b>');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('leaves a slot for a demo, with its description', () => {
    expect(renderMarkdown('Before\n\n![The word, read "A & B"](demo:sight-reading)\n\nAfter')).toBe(
      '<p>Before</p>\n<div class="md-demo" data-demo="sight-reading" data-alt="The word, read &quot;A &amp; B&quot;"></div>\n<p>After</p>\n',
    );
  });

  it("puts the numbered list straight after a demo inside its slot, as the demo's steps", () => {
    const html = renderMarkdown('![A card](demo:letter-card)\n\n1. **Its name**\n2. The letter, בית\n\nAfter\n\n1. Not a step');
    expect(html).toMatch(/^<div class="md-demo" data-demo="letter-card" data-alt="A card"><ol class="md-demo-steps">\n<li><strong>Its name<\/strong><\/li>\n<li>The letter, <span lang="he"[^>]*>בית<\/span><\/li>\n<\/ol>\n<\/div>\n<p>After<\/p>\n<ol>/);
  });

  it("doesn't take a bulleted list, or one after other text, as a demo's steps", () => {
    expect(renderMarkdown('![A card](demo:letter-card)\n\n- A bullet')).toContain('data-alt="A card"></div>\n<ul>');
    expect(renderMarkdown('![A card](demo:letter-card)\n\nText\n\n1. One')).toContain('data-alt="A card"></div>\n<p>Text</p>');
  });

  it("leaves a numbered list after a demo that doesn't take steps on the page", () => {
    expect(renderMarkdown('![The chart](demo:alphabet-chart)\n\n1. Click a letter')).toBe(
      '<div class="md-demo" data-demo="alphabet-chart" data-alt="The chart"></div>\n<ol>\n<li>Click a letter</li>\n</ol>\n',
    );
  });

  it("passes a demo its parameters, Hebrew and all", () => {
    expect(renderMarkdown('![The chart](demo:alphabet-chart?letters=כלמנ)')).toBe(
      '<div class="md-demo" data-demo="alphabet-chart" data-params="letters=כלמנ" data-alt="The chart"></div>\n',
    );
  });

  it('puts words split into syllables one after another in a row, and one on its own or any other demo as it was', () => {
    const demo = (word: string) => `![${word}](demo:syllables?word=${word})`;
    const row = renderMarkdown(`${demo('אֵלַי')}\n\n${demo('בָּרָא')}\n\nAfter`);
    expect(row).toMatch(/^<div class="md-demo-row">\n(<div class="md-demo" [^>]*><\/div>\n){2}<\/div>\n<p>After<\/p>\n$/);
    expect(renderMarkdown(`${demo('אֵלַי')}\n\nText\n\n${demo('בָּרָא')}`)).not.toContain('md-demo-row');
    expect(renderMarkdown('![a](demo:sight-reading)\n\n![b](demo:sight-reading)')).not.toContain('md-demo-row');
    expect(renderMarkdown(`1. One\n\n   ${demo('אֵלַי')}\n\n   ${demo('בָּרָא')}`)).toContain('md-demo-row');
  });

  it('keeps a demo link inside a sentence as an ordinary image', () => {
    expect(renderMarkdown('See ![x](demo:sight-reading) here')).toContain('<img src="demo:sight-reading"');
  });
});

describe('images', () => {
  it('serves a picture from the site, whatever the page address', () => {
    expect(renderMarkdown('![A field](images/sowing-seed.png)')).toContain('<img src="/images/sowing-seed.png" alt="A field">');
  });

  it('keeps links with a scheme or a leading slash, and honours another base', () => {
    expect(imageSrc('https://example.test/a.png')).toBe('https://example.test/a.png');
    expect(imageSrc('/images/a.png')).toBe('/images/a.png');
    expect(imageSrc('./images/a.png', '/app')).toBe('/app/images/a.png');
    expect(imageSrc('images/a.png', '/app/')).toBe('/app/images/a.png');
  });
});
