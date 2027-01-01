import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_VOCAB } from './storage';
import { hasNewWord, loadNewWord, saveNewWord } from './vocabNews';

describe('the dot for a new word', () => {
  beforeEach(() => {
    const saved = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => void saved.set(k, v),
      removeItem: (k: string) => void saved.delete(k),
    });
  });

  it('is remembered until the tab is opened', () => {
    expect(loadNewWord()).toBeNull();
    saveNewWord(5);
    expect(loadNewWord()).toBe(5);
    saveNewWord(null);
    expect(loadNewWord()).toBeNull();
  });

  it('only shows while the word is among the learner’s', () => {
    const vocab = { ...EMPTY_VOCAB, collected: { elohim: { at: 5 } } };
    expect(hasNewWord(vocab, 5)).toBe(true);
    expect(hasNewWord(vocab, null)).toBe(false);
    expect(hasNewWord(EMPTY_VOCAB, 5)).toBe(false);
    expect(hasNewWord({ ...EMPTY_VOCAB, collected: { elohim: { at: 9 } } }, 5)).toBe(false);
  });

  it('does without storage', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadNewWord()).toBeNull();
    expect(() => saveNewWord(5)).not.toThrow();
  });
});
