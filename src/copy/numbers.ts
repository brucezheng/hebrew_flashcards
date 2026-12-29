/** A count as copy writes it: in words up to ten, then in figures. */
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const countWord = (n: number): string => WORDS[n] ?? n.toLocaleString('en');
