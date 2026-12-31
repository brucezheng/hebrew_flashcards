# Transliteration

All transliteration in the app follows the **Academy of the Hebrew Language's 2006 romanization rules**, which the UN adopted as its standard in 2007. That covers the letter cards, the letters' Hebrew names, the vowels, the example words, the nouns, and the notes and lesson tips. The 2006 rules write Hebrew as it is pronounced today. They don't mark vowel length or the old soft/hard split of ג ד ת.

Source: the "2006" column of the comparison table in Wikipedia's [Romanization of Hebrew](https://en.wikipedia.org/wiki/Romanization_of_Hebrew). The Academy's own rules document wasn't reachable when this was set up, so check it if one of the rules below looks wrong.

## Letters

| Letter | Written | Notes |
|---|---|---|
| א | `'` | Only between vowels or right after a letter. Otherwise not written: אֱלֹהִים elohim, רֹאשׁ rosh |
| בּ / ב | b / v | |
| גּ ג | g | Same with or without dagesh |
| דּ ד | d | Same with or without dagesh |
| ה | h | Not written when silent at the end of a word: שָׁנָה shana |
| ו | v | When ו is the letter vav. As a vowel letter, see below |
| ז | z | |
| ח | ẖ | Kept apart from כ kh: חֶרֶב ẖerev |
| ט | t | |
| י | y | |
| כּ / כ ך | k / kh | |
| ל | l | |
| מ ם | m | |
| נ ן | n | |
| ס | s | |
| ע | `'` | Same rule as א: עִיר ir |
| פּ / פ ף | p / f | |
| צ ץ | ts | |
| ק | k | Same as כּ |
| ר | r | |
| שׁ / שׂ | sh / s | |
| תּ ת | t | Same with or without dagesh |

## Vowels

| Written | Vowels |
|---|---|
| a | patah, kamats, hataf patah, kamats he (ָה, the ה not written) |
| e | seggol, tsere, hataf seggol, tsere yod (ֵי), seggol yod (ֶי), vocal sheva |
| i | hirik, hirik yod (ִי) |
| o | holam, holam vav (וֹ), kamats hatuf, hataf kamats |
| u | kubbuts, shuruk (וּ) |
| not written | silent sheva: מִשְׁפָּט mishpat |

## Other rules

- **Vowel length isn't marked.** On the vowel cards, the Type line (long, short, reduced) carries it.
- **Vocal sheva is always e** (בְּרִית berit), even where everyday speech drops it.
- **Doubled letters** (dagesh forte) are written twice: בָּתִּים battim. Two-letter spellings aren't doubled: אִשָּׁה isha.
- **Furtive patah** is written where it's said, before the final letter: רוּחַ ruaẖ.
- **The ending ָיו** is written av, without its silent י: פָּנָיו panav.
- **הִוא**, how the Torah often writes הִיא, is hi.
- **Letter names** use the same spelling: Vav, Samekh, Kof. Het keeps its usual English name; its Hebrew name is transliterated ẖet.
- **Vowel names** do too, with ẖ written h as in Het: Kamats, Patah, Seggol, Hirik, Holam, Kubbuts, Sheva, Hataf patah (Hebrew names kamats, pataẖ, seggol, ẖirik, ẖolam, kubbuts, sheva, ẖataf pataẖ).

## Letters with two sounds in the lessons and practice

The table above is for pointed text, where the dot says which sound a letter makes. The lessons and Sight Reading show letters without dots, so a bare ב, כ, פ or ש could be either sound. There, either transliteration is right: ב `b` or `v`, כ `k` or `kh`, פ `p` or `f`, ש `sh` or `s`. The first one is shown first (it matches the letter's name). This is set by each letter's `taught` in `src/data/alphabet.ts`. The final forms ך and ף have one sound, `kh` and `f`. Once the *Shin and Sin* lesson has taught the dot, a ש written with it has one sound, the one its dot says: שׁ `sh`, שׂ `s`. Likewise, once the *Dagesh* lesson has practised a letter with and without its dagesh, sight reading reads it as written: בּ `b`, and a bare ב `v`. The soft forms go by their own names there: Vet, Khaf, Fe. And once the *Vav Vowels* lesson has taught Vav as a vowel letter, a ו written with its dot is typed as the vowel: וֹ `o`, וּ `u` (יוֹם `yom`). It's the one place sight reading has a vowel in the answer; a bare ו is still `v`.

## When adding content

Every `translit` and `nameTranslit` in `src/data/` follows these rules, and so does any transliteration inside a note or tip. In copy, a transliteration goes in `backticks`; see [FORMATTING.md](FORMATTING.md).
