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
| ה | h | Written at the end of a word too, even when silent: שָׁנָה shanah |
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
| a | patah, qamets, hateph patah, qamets he (ָה, written ah) |
| e | segol, tsere, hateph segol, tsere yod (ֵי), segol yod (ֶי), vocal shewa |
| i | hireq, hireq yod (ִי) |
| o | holem, holem vav (וֹ), qamets hatuf, hateph qamets |
| u | qibbuts, shureq (וּ) |
| not written | silent shewa: מִשְׁפָּט mishpat |

## Other rules

- **A final ה is written h**, even where it's silent (חַיָּה ẖayyah), so a learner can see it's there. This is the one place we part from the 2006 rules, which leave a silent final ה out.
- **Vowel length isn't marked.** On the vowel cards, the Type line (long, short, reduced) carries it.
- **Vocal shewa is always e** (בְּרִית berit), even where everyday speech drops it.
- **Doubled letters** (dagesh forte) are written twice: בָּתִּים battim. Two-letter spellings aren't doubled: אִשָּׁה ishah.
- **Furtive patah** is written where it's said, before the final letter: רוּחַ ruaẖ.
- **Letter names** use the same spelling: Vav, Samekh, Kof. Het keeps its usual English name; its Hebrew name is transliterated ẖet.

## When adding content

Every `translit` and `nameTranslit` in `src/data/` follows these rules, and so does any transliteration inside a note or tip.
