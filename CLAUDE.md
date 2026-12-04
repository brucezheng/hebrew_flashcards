# Biblical Hebrew Flashcards

A learning app for Biblical Hebrew: lessons, practice and flashcards. See [README.md](README.md) for how it works, [docs/TERMINOLOGY.md](docs/TERMINOLOGY.md) for letters and diacritics, and [docs/TRANSLITERATION.md](docs/TRANSLITERATION.md) for the transliteration rules every `translit` follows.

```sh
npm run dev     # local app; "Edit copy" saves text straight to src/content/
npm test        # Vitest
npm run build   # type-check and build
```

Interface text and lesson text live in `src/content/` (Markdown), not in components. Add new UI strings to `src/content/ui.md` and `UI_KEYS` in `src/copy/content.ts`.

## Letters and diacritics

Alef, Bet, and the rest are letters. Vowel points, dagesh, and the shin and sin dots are diacritics. Say "letter" for א–ת (and the final forms) in copy, comments, and code names. A vowel letter (וֹ, ִי, ָה) is still a letter. The full convention is in [docs/TERMINOLOGY.md](docs/TERMINOLOGY.md).

## How we talk to the learner

Learning a language means getting things wrong, a lot. The app should never make someone feel bad about that. Every piece of feedback, copy and progress display follows these rules.

**Mistakes are part of practice, not failures.**
- Never use "Wrong", "Incorrect", "Failed" or "Mistake" in feedback. A miss gets a gentle head like "Not quite", or "Close!" when it nearly was right.
- Don't show scores: no "7 of 10 right", no counts of misses, no accuracy. Progress shows how far through a round or lesson someone is ("4 / 10"), never how many they got right. It moves forward with every answer, right or not. Where a missed question comes back, it adds one to the total; use `progressThrough` in `src/engine/lessons.ts`.
- Don't announce what happens because of a miss ("This word will come back next round", "You'll have to redo this"). Repetition happens quietly in the background. The learner just keeps practicing.
- Completion comes from showing up and putting in the reps (two rounds of Sight Reading), not from reaching an accuracy bar.

**Every miss teaches something.**
- Show the right answer and why, such as the word broken down letter by letter.
- When a miss is a near miss, say so and teach the difference. For example, one letter read as a look-alike gets "Close! You read י (Yod `y`) as ו (Vav `v`)." plus a one-line hint, "Yod is shorter than Vav." (from `src/content/look-alikes.md`).

**Misunderstanding the task isn't a miss.**
- If an answer shows that the learner misread the instructions rather than the Hebrew, explain and let them try again without counting it. For example, someone typing vowels in a letters-only practice gets a note and a retry, and so does someone typing `b` for an unpointed ב (that's בּ, with a dot): the practice reads every letter without its dot, but in the real, pointed word they may well be right.

**Reassure, especially early on.**
- Say plainly when something is expected to feel odd or hard ("The words won't sound right yet. Don't worry about that, this is just practice.").
- Lesson copy is warm, casual and a little playful, written as one person talking to another. Keep that voice in new copy.

**Show, don't just tell.**
- Every new idea in a lesson gets a worked example: a real word, read letter by letter, ideally one the learner will meet in Genesis 1 or Psalm 2.
- Lean on English to explain the strange parts (s in "sun" and "rose", the silent k in "know").
- Put an image in wherever there's something to see: a mark, a letter that looks like another, a word broken down. Look at the alphabet lessons for how many. Make them with `node scripts/render-text-images.mjs` (its header lists the kinds, such as word breakdowns, words with one letter or mark in red, and look-alikes side by side), and add a new kind to the script when none fits. Write alt text that says what the image shows.
- Don't repeat what the page already shows. A vowel's page lists its sound and length, so its notes don't need to.

When you add a new kind of question, practice or screen, check it against these rules before it ships: what does someone see right after they get it wrong?
