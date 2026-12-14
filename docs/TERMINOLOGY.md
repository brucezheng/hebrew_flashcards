# Letters and diacritics

Alef, Bet, and the rest are **letters**. Vowel points, dagesh, and the other dots and dashes are **diacritics**. Use those two words in lesson text, card notes, the interface, comments, and names in the code.

## Letters

A letter is one of the 22 signs of the alphabet, א through ת, plus the five final forms (ך ם ן ף ץ). Shin (שׁ) and Sin (שׂ) count as two letters: the dot above ש picks which one.

That is what the **Letters** section teaches and what the **Letters** deck drills. In code the section file is `src/content/sections/letters.md` (id `letters`) and the deck id is `letters`. `isLetter` in `src/engine/hebrew.ts` matches this set: U+05D0–U+05EA, final forms included.

A **vowel letter** is still a letter. Vav, Yod, and He sometimes spell a vowel (וֹ, וּ, ִי, ָה). The sign on the page is the letter. The vowel it stands for is not a second character, and it is not a diacritic.

Roots are written with letters. In a root, ש is written שׁ or שׂ so the letter is unambiguous.

## Diacritics

A diacritic is a mark written on or beside a letter. It is not a letter. The Diacritics section of the course is where they are taught. `isMark` in `src/engine/hebrew.ts` matches this set.

- **Vowel points:** patah, kamats, tsere, seggol, hirik, holam, kubbuts, sheva, and the hataf vowels. The Vowels deck drills these. On a card, a vowel point sits on a carrier letter (usually בּ) so it can be read as a syllable.
- **Dagesh:** the dot inside a letter. Dagesh lene marks the hard sound of a begadkefat letter (בּ beside ב). Dagesh forte doubles a letter (בָּתִּים battim). The dot is a diacritic either way. Bet is still one letter; the Letters deck shows both shapes because the sound changes.
- **The shin dot and the sin dot.**
- **Cantillation** and the other chanting marks, when they come up.

Take the diacritics off a word and the letters are what is left (`stripPoints`).

## Words to use

Say letter, letters, the Letters section, the Letters deck, unpointed letters, carrier letter, doubled letter, and the letter before it.

"Vowel letter" stays. It names a letter that is spelling a vowel, which is different from a vowel point.
