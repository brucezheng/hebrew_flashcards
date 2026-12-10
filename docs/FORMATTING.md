# Formatting Hebrew, transliteration, sounds and meanings

Lesson copy talks about four kinds of text. Each one has one way to write it in the Markdown in `src/content/`, and the app decides how it looks.

| Kind | Write it | Example | How it shows |
|---|---|---|---|
| Hebrew | as is | יום | Hebrew font, right to left (added for you) |
| Transliteration | in `` `backticks` `` | `` `yom` ``, `` `kh` ``, `` `'` `` | a light chip; a single sound (one letter's or vowel's, from `TRANSLIT_SOUNDS` in `src/copy/translit.ts`) is boxed, as on the letter cards |
| Pronunciation | in `*italics*` | `*oo*`, `*yawm*`, `*yoos-TEE-tee-ah*` | italics |
| Translation | in `"double quotes"` | `"day"` | as written |

## The rules

1. **Hebrew:** type it as is. Name a letter with its name first, then the letter in parentheses: Bet (ב). Not ב Bet, and not in bold.
2. **Transliteration** is the app's own spelling of Hebrew, the one in [TRANSLITERATION.md](TRANSLITERATION.md): what a learner would type. It always goes in backticks: a whole word (`yom`), a single sound (`kh`), or a word read letter by letter as Sight Reading asks for it (`'lhym`).
3. **Pronunciation** is how something sounds, when that isn't our transliteration: a sound (a *b* sound, *oo*), an old or reconstructed form (*yawm*, *kawkabu*), a respelling (*yoos-TEE-tee-ah*), or a sound in an English word (the *ch* in *loch*). It goes in italics.
4. **English words and letters talked about as words** go in italics too: the *k* in *knight*. Capitals naming a letter (the letter J, IVSTITIA) stay plain.
5. **Translation** goes in straight double quotes: "day". Not ‘single’ or “curly” quotes, and not in parentheses.
6. **All together**, always in this order, with no commas or parentheses between them: יום `yom` "day". The transliteration or the meaning can be left out: מֶלֶךְ "king", or יום `yom`. A pronunciation doesn't go straight after Hebrew, where it would look like a transliteration slip; say it in words instead: כּוֹכָב `kokhav` "star" was once said *kawkabu*.

When in doubt between backticks and italics, ask: is this how we'd write it in Latin letters (backticks), or how it sounds (italics)? "Bet makes a *b* or a *v* sound, so `b` and `v` are both right."

Bold is for a new term (**dagesh**, **Sin dot**), not for Hebrew, letter names or any of the four kinds above.

## What checks it

`src/copy/formatting.test.ts` fails `npm test` on the usual slips: Hebrew followed by italics or parentheses, or by a plain transliteration before a meaning, commas between the parts, ב Bet order, bold letter names, a single sound in quotes, and curly quotes. It reads what the learner sees: lesson and section files, and every other file's sections (not their intro notes, nor image descriptions).

Text drawn into images (`npm run images`) and text built in components follow the same rules, but the test doesn't read them.
