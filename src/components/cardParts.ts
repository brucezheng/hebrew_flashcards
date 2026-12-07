// The parts of a letter's card (TeachCard.tsx), top to bottom. The card tour
// (LetterCardTour.tsx) steps through them in this order. On their own, with no
// imports: the card and the tour import each other through the copy's demos.

export const CARD_PARTS = ['name', 'letter', 'sound', 'translit', 'tip'] as const;
export type CardPart = (typeof CARD_PARTS)[number];
