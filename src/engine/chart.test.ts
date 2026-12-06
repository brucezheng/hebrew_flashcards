import { describe, expect, it } from 'vitest';
import { letters } from '../data/alphabet';
import { ALPHABET, alphabetChart, chartMarks, soundLabel } from './chart';

describe('alphabet chart', () => {
  const chart = alphabetChart(letters);

  it('has the 22 letters in order, each with its name', () => {
    expect(chart.map((l) => l.id)).toEqual(ALPHABET);
    expect(chart.map((l) => l.name).slice(0, 5)).toEqual(['Alef', 'Bet', 'Gimel', 'Dalet', 'He']);
    expect(chart.at(-2)?.name).toBe('Shin');
  });

  it('says each name the way its lesson does (Bet as bet, not vet)', () => {
    const bet = chart.find((l) => l.id === 'ב');
    expect(bet?.hebrewName).toBe('בֵּית'.normalize('NFC'));
  });

  it('shows silent letters as silent, and every sound a letter can have', () => {
    const label = (id: string) => soundLabel(chart.find((l) => l.id === id)!);
    expect(label('א')).toBe('silent');
    expect(label('ע')).toBe('silent');
    expect(label('ב')).toBe('b/v');
    expect(label('כ')).toBe('k/kh');
    expect(label('ש')).toBe('sh/s');
    expect(label('ח')).toBe('ẖ');
  });
});

describe('chartMarks', () => {
  it('reads the letters to put in red, ignoring spaces', () => {
    expect(chartMarks('כלמנ')).toEqual(['כ', 'ל', 'מ', 'נ']);
    expect(chartMarks(' כ ל ')).toEqual(['כ', 'ל']);
    expect(chartMarks(undefined)).toEqual([]);
  });

  it("refuses anything that isn't on the chart", () => {
    expect(() => chartMarks('כx')).toThrow(/x/);
    expect(() => chartMarks('ך')).toThrow(); // final forms aren't on it
  });
});
