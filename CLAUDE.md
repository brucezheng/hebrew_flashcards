# Learn Biblical Hebrew

A learning app for Biblical Hebrew: lessons and practice. See [README.md](README.md) for how it works, [docs/TERMINOLOGY.md](docs/TERMINOLOGY.md) for letters and diacritics, [docs/TRANSLITERATION.md](docs/TRANSLITERATION.md) for the transliteration rules every `translit` follows, and [docs/FORMATTING.md](docs/FORMATTING.md) for how copy writes Hebrew, transliteration, pronunciation and translation.

```sh
npm run dev     # local app; "Edit copy" saves text straight to src/content/
npm test        # Vitest
npm run build   # type-check and build
npm run images  # re-render the text images in public/images/ink/ (add -- <file>.png for just one)
npm run audio   # record Hebrew words with the Azure voice Avri into public/audio/words/ (needs a key: see docs/AUDIO.md)
npm run streak-emails   # email the streak reminders that are due, as GitHub Actions does every hour (needs keys: see docs/STREAK_EMAILS.md)
```

To show someone a lesson, link its review, every screen of it at once: `/review/<lesson id>` on the PR's Firebase preview, or on `npm run dev` (see [README.md](README.md#lessons)).

Interface text and lesson text live in `src/content/` (Markdown), not in components. Add new UI strings to `src/content/ui.md` and `UI_KEYS` in `src/copy/content.ts`.

In copy, write Hebrew as is, transliteration in `backticks`, pronunciation (and English words as words) in *italics*, and translation in "double quotes", in that order: יום `yom` "day". A test checks it; the details are in [docs/FORMATTING.md](docs/FORMATTING.md).

## Branches

Name a new branch with a prefix for the kind of work, then what it's for:
- `feature/` for something new or changed in the app, like `feature/dagesh-lesson`
- `bugfix/` for fixing something broken, like `bugfix/quiz-skip`
- `docs/` for documentation only, like `docs/verse-of-the-day`
- `chore/` for everything else (tooling, tests, cleanup), like `chore/branch-naming`

The part after the prefix is lowercase words joined by hyphens, at most 20 characters. It describes what the first request in the session asks for, even if the work grows from there. Use this instead of a generated name like `claude/keen-galileo-hkk4qc`.

## Saved progress: the app is in alpha

Losing some saved progress isn't the end of the world, so don't let it hold back a change that makes the app better.
- New lessons can go anywhere in the course, even before lessons someone has already finished. They show up as not done yet, and that's fine.
- A lesson ID (what completion is saved under) can be renamed or removed. That lesson's progress is lost; say so in the PR.
- Changing what's saved (in `localStorage` or Firestore) doesn't need a migration. Old data that no longer fits can be dropped. The one thing that matters is that the app still loads with it.

## Letters and diacritics

Alef, Bet, and the rest are letters. Vowel points, dagesh, and the shin and sin dots are diacritics. Say "letter" for א–ת (and the final forms) in copy, comments, and code names. A vowel letter (וֹ, ִי, ָה) is still a letter. The full convention is in [docs/TERMINOLOGY.md](docs/TERMINOLOGY.md).

## How we talk to the learner

Learning a language means getting things wrong, a lot. The app should never make someone feel bad about that. Every piece of feedback, copy and progress display follows these rules.

**Mistakes are part of practice, not failures.**
- Never use "Wrong", "Incorrect", "Failed" or "Mistake" in feedback. A miss gets a gentle head like "Not quite", or "Close!" when it nearly was right.
- Don't show scores: no "7 of 10 right", no counts of misses, no accuracy. Progress shows how far through a round or lesson someone is ("4 / 10"), never how many they got right. It moves forward with every answer, right or not. Where a missed question comes back, it adds one to the total; use `progressThrough` in `src/engine/lessons.ts`.
- Don't announce what happens because of a miss ("This word will come back next round", "You'll have to redo this"). Repetition happens quietly in the background. The learner just keeps practicing.
- Completion comes from showing up and putting in the reps (five rounds of Sight Reading), not from reaching an accuracy bar.

**Every miss teaches something.**
- Show the right answer and why, such as the word broken down letter by letter.
- When a miss is a near miss, say so and teach the difference. For example, one letter read as a look-alike gets "Close! You read י (Yod `y`) as ו (Vav `v`)." plus a one-line hint, "Yod is shorter than Vav." (from `src/content/look-alikes.md`).

**Misunderstanding the task isn't a miss.**
- If an answer shows that the learner misread the instructions rather than the Hebrew, explain and let them try again without counting it. For example, someone typing vowels in a letters-only practice gets a note and a retry, and so does someone asked for a letter's other transliteration who types the one they already gave.
- Don't count an answer that's right for the real word as a miss. A letter with two sounds (ב b or v, כ k or kh, פ p or f, ש sh or s) is right either way in unpointed words, since nothing on the page says which sound it is.

**Reassure, especially early on.**
- Say plainly when something is expected to feel odd or hard ("The words won't sound right yet. Don't worry about that, this is just practice.").
- Lesson copy is warm, casual and a little playful, written as one person talking to another. Keep that voice in new copy.

When you add a new kind of question, practice or screen, check it against these rules before it ships: what does someone see right after they get it wrong?
