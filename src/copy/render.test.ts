import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './render';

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

  it("passes a demo its parameters, Hebrew and all", () => {
    expect(renderMarkdown('![The chart](demo:alphabet-chart?letters=כלמנ)')).toBe(
      '<div class="md-demo" data-demo="alphabet-chart" data-params="letters=כלמנ" data-alt="The chart"></div>\n',
    );
  });

  it('keeps a demo link inside a sentence as an ordinary image', () => {
    expect(renderMarkdown('See ![x](demo:sight-reading) here')).toContain('<img src="demo:sight-reading"');
  });
});
