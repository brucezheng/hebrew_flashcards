# Learn Biblical Hebrew

A personal app for learning Biblical Hebrew. Lessons teach the alphabet step by step. Flashcards cover the alphabet (letters and vowels), nouns, Qal perfect and imperfect, and pronominal suffixes (possessive on nouns, object on verbs), with Hebrew → English, Leitner-box spaced repetition, audio, and reference paradigm tables (at `/reference`, out of the top bar). There is no backend; progress is saved in `localStorage`. Alef, Bet, and the rest are letters; vowel points and dagesh are diacritics. That split is written down in **[docs/TERMINOLOGY.md](docs/TERMINOLOGY.md)**.

```sh
npm install
npm run dev          # http://localhost:5173
npm test             # paradigm + SRS unit tests (Vitest)
npm run build        # type-check and build to dist/
```

## Tone

Mistakes are part of practice. Feedback never scolds, there are no scores or right/wrong counts, and missed items come back quietly instead of being announced. Every miss shows the right answer and why, and a near miss says "Close!" and explains the difference. The full guidelines, for people and coding agents alike, are in [CLAUDE.md](CLAUDE.md#how-we-talk-to-the-learner).

## Onboarding

When cloud sync is set up, the app needs an account: signed out, it shows only the sign-in screen, at `/`, and any other address goes there in its place (not while the existing sign-in is still being checked, so someone already signed in keeps the address they opened). There's no way to continue without signing in for now. Without cloud sync (a local `npm run dev` with no `VITE_FIREBASE_*`), there's nothing to sign in to, so nothing is gated.

The first time someone signs in (or opens the app, without cloud sync), it goes straight into the first lesson, *Welcome*.

- **When it's done:** onboarding counts as done once that lesson opens. The version they went through is saved as `onboarding: { version, at }` in the browser, and synced with their account. When two devices disagree, the higher version wins. An account that already onboarded on another device skips the lesson after signing in.
- **To show it again:** after changing onboarding, raise `version` in [src/data/onboarding.ts](src/data/onboarding.ts). Everyone below that version goes through it again. The lesson it opens is set there too (`lessonId`).

## Lessons

The app opens on **Home** (`/`, and the brand in the top bar): the next lesson and a practice to come back to, each as a card, and a link to all the lessons. The top bar links to the app's sections. **Lessons** holds the course. **Practice** holds every practice the learner has unlocked, and only shows once there's one (below). On a phone they show as icons only (an open book and a target). The paradigm tables (**Reference**: the alphabet, nouns, verbs and suffixes) are at `/reference`, and the flashcard decks (below) from an earlier version of the app are at `/legacy`, both out of the top bar: nothing links there, so only someone who types it finds them. Settings open from the gear in the top bar, over whatever screen you're on. Lessons come in numbered sections:

- **Section 0, Introduction (Start here!):** *Welcome*, a reading lesson.
- **Section 1, Writing system:**
  - **1.1 Hebrew Writing System Overview:** three reading lessons on where the alphabet came from, each one page with a true/false quiz. *Invention of the Alphabets* (`alphabets`, an ID from when the three were one lesson) goes from spoken to written language, Egyptian signs for meaning and for sound, and the Phoenician alphabet (`phoenician-chart`). *Here Are the Generations of Alphabets* (`alphabet-generations`) is the alphabet's family tree (`alphabet-family`), how Hebrew swapped Paleo-Hebrew for the Aramaic script, a tour of the Great Psalms Scroll (`scroll-tour`), YHWH in both scripts, and the jot. *Abjads and Diacritics* (`abjads`) is why the vowels went unwritten (`letter-trees?letters=AEIOU`, `phoenician-chart`), how an abjad works (`abjad-steps`), the scroll again with no vowel marks (`scroll-tour?tour=vowels`), and the Masoretes, who added them.
  - **1.2 Letters:** the letters without dagesh, four or five a lesson: א–ד, ה–ח, ט–ל, מ–פ, צ–ת, then the five final forms. *Review: Alef to Het* and *Review: Tet to Pe* come along the way, and *Review: Alef to Tav* (names and letters only, no typing) after the final forms. Then two practices to come back to anytime: *Practice: Sight Reading Letters*, each letter on its own (two rounds to complete), and *Practice: Sight Reading Words*, words from Genesis 1 and Psalm 2 (five rounds), which opens once Sight Reading Letters is complete.
  - **1.3 Diacritics:** two reading lessons on why the diacritics were needed. *Language Sound Shifts* (`sound-changes`) is on how languages change how they sound while their spelling stays put: one page that traces *reason* and *prove* to today with `sound-changes` demos, starting from Shakespeare's puns and rhymes, then shows where the silent *k* in *knight* came from, followed by a true/false quiz. *Fixing Outdated Spelling* (`fixing-spelling`) starts with *justice*, which Latin wrote IVSTITIA with one I for two sounds, traced to today with a `sound-changes` demo, then Trissino's 1524 idea of a tailed I for the *j* sound (`i-j-flow.png`), then the Hebrew word כּוֹכָב *kokhav*, whose second כ and ב went soft after a vowel, and the dagesh that tells Kaf's two sounds apart, followed by a true/false quiz. Its second page shows the letters with more than one sound in red on an alphabet chart (`play=no&sounds=no`), Vav among them, and is followed by a sounds practice on ש, ב, פ and כ, so they're fresh for the lessons that follow. Then *Shin and Sin* (`shin-sin`), a reading lesson: the shin and sin dots, with the `shin-sin` demo, a practice on שׁ and שׂ, then straight into four words to sight read whose ש has its dot. Then *Dagesh* (`dagesh`), on the three letters a dagesh hardens: a first page with the `dagesh-alphabet` demo, then a page each for Bet and Vet, Kaf and Khaf, Pe and Fe, each with the `dagesh-letter` demo and followed by a practice on the two forms and four words to sight read. ג ד ת take a dagesh too but sound the same either way, so they're left out. Then *Vav Vowels* (`vav-vowels`), on Vav as a vowel letter, in three pages. *How Vav became U*: Vav's family tree (`letter-trees?letters=ו`), Waw as a `w`, how a `w` is a quick *u* and became vowels elsewhere too (Greek Upsilon, Latin V, English U and Y, Arabic و), then ובכל "and over all" step by step with the `letter-sounds?word=uvekhol` demo, from *wvkhl* to *wevekhol*, *wvekhol* and *uvekhol*, where the first *e* drops out and ו's `w`, left with no vowel, turns into *u*. *How Vav became O*: יום "day" with the `letter-sounds?word=yom` demo, from *ywm* to *yawm* to *yom*, with ו's sound turning from `w` into *o*; scribes then wrote ו for *o* and *u* elsewhere too. Each of those two pages has a true/false quiz after it. *Three Vavs*: the dots that tell the three apart, shown with the `vav` demo, followed by a practice on ו, וֹ and וּ and six words to sight read. Then *Review: Letter Variants* (`letter-variants-review`) asks every variant those practices taught, once each: שׁ and שׂ, בּ and ב, כּ and כ, פּ and פ, ו, וֹ and וּ, with ב, כ and פ as Vet, Khaf and Fe. Last comes *Practice: Sight Reading Letter Variants* (`sight-reading-variants`), Sight Reading Words' words plus Psalm 1's (42 words Sight Reading Words never asks, so there's something fresh to read; its two planned rounds ask 20 of them, `freshInPlan` in the outline), written with their letter variants (the shin and sin dots, a dagesh in ב כ פ, וֹ and וּ; `src/data/variantWords.ts`), so ב reads only as `v` and בּ only as `b`. A letter read as its own variant (בּ typed `v`, שׂ typed `sh`) gets, over the look-alike hint, "Now that we're including the diacritic, you have to type `b` for Bet!" (`quiz.word-variant-sound`, `VariantNote`). Every round is 25 words, Sight Reading Words' most, from the first (`roundSize` in the outline; the first two rounds are planned at that size). Two rounds complete it. Then *Vowel Marks* (`vowel-marks`), a reading lesson on the vowel points (not the vowel letters), in three pages. The first shows every vowel mark on Alef, with the `vowel-chart` demo stepping from the Tiberian sounds to the Modern ones, then where they came from (the Aleppo Codex and a page of the Hexapla with the Secunda, both public domain from Wikimedia Commons, in `public/images/`), followed by a true/false quiz. The second shows a vowel mark on a letter like a subscript (`vowel-mark-subscript.png`) and layered with a dagesh (`dagesh-and-vowel.png`), then the `vowel-on-letter` demo to put any of them on a letter. The third is on vowel quality and length, with the `vowel-groups` demo, followed by a true/false quiz on the whole lesson. Then *The A Vowels* (`a-vowels`), the first of the vowel marks a group at a time, by quality: Kamats, Patah and Hataf patah, all read `a`. It's a vowels lesson (below), and its intro shows the `vowel-groups?quality=a` demo. Hataf kamats looks like Kamats but is in the *o* group, so it's left for that lesson. Then *The I and E Vowels* (`i-e-vowels`), two qualities in one lesson: Hirik (`i`), then Tsere, Seggol and Hataf seggol (`e`), with the `vowel-groups?quality=i,e` demo (a comma picks out more than one row). It leaves out Hirik yod (ִי) and Tsere yod (ֵי), which are vowel letters, and Sheva, which has no quality of its own. Then *The O and U Vowels* (`o-u-vowels`): Holam and Hataf kamats (`o`), then Kubbuts (`u`), with the `vowel-groups?quality=o,u` demo. It leaves out Holam vav (וֹ) and Shuruk (וּ), which Vav Vowels teaches. Then *Sheva* (`sheva`), the last of them, a vowels lesson on Sheva alone. Its intro shows the `vowel-groups?quality=none` demo with Sheva picked out, says it can be vocal or silent (only vocal Sheva matters here; telling them apart waits for the syllable lessons), shows it inside every hataf vowel (`sheva-in-hataf.png`), and traces שְׁלֹמֹה "Solomon" from the Septuagint to today with the `sound-changes?word=shlomo` demo, its first vowel wearing down from *a* to a quick *a*, a quick *e* and nothing. Then it covers what Sheva sounded like, English vowel reduction and where the name *schwa* came from, and why the course reads vocal Sheva as `e`. A true/false quiz on the intro comes before Sheva's page, then the usual practice, which asks no quality, since Sheva has none, and reads Sheva on every letter but א ה ח ע (a Sheva under one of those is silent, since a vocal one there is a hataf vowel; `syllablesOf`). A syllable typed as just its letter (`b` for בְּ) is how it reads with a silent Sheva, so it gets a note that every Sheva here is vocal and another try (`quiz.syllable-silent-sheva`). Then *Review: Vowel Marks* (`vowel-review`), a review of the vowel marks rather than the letters (`vowels: true` in the outline). It opens with its "## Vowel Chart": an empty chart of qualities (rows) and lengths (columns) to put all eleven marks in (`VowelChartSort`). A mark can be dragged to its spot, or tapped and then its spot tapped, which works the same with a finger, a mouse or the keyboard; the marks to place stay pinned at the bottom of the screen so every spot can be reached on a phone. Spots and marks are the same size squares, and the marks wait in rows of six (a placed one leaves its place empty, so the rest don't move). A line above them says what the last mark put down is: a mark put in the wrong spot stays in hand ("Close!" when its row or column was right), and a mark in the right spot stays there. Then come two rounds of questions: name each of the eleven, then read each on a letter. Last comes *Practice: Sight Reading Vowels* (`sight-reading-vowels`), Sight Reading Letter Variants' words with their vowel marks, typed with their vowels for the first time (`vowels: true` on a words lesson, below). Its intro shows the `sight-reading?vowels=yes` demo reading הַשָּׁמַיִם `hashamayim`. Last comes *Vowel Mark Exceptions* (`exceptions`), a reading lesson on what Sight Reading Vowels leaves out: a page each on furtive Patah (נֹחַ `noaẖ`), kamats katan (כָּל `kol`) and the divine name (יְהוָה, read `adonay`), each opening with that word and how it's read and followed by a true/false quiz. Each opens with an image (`furtive-patah.png`, `kamats-katan.png`, `divine-name.png`) with the vowel mark and the vowel it's read as in red. Where the divine name's page says why the Masoretes put another word's vowels on it, the `divine-name` demo (`DivineNameDemo`) shows how. It waits on its first picture until its Play button is pressed (then Replay): it starts on the bare letters יהוה, labelled YHWH, and אֲדֹנָי slides in beside it with its reading, `adonay` "my Lord", under it. In one glide its Hataf patah and Kamats move under the new letters (the Hataf patah turning into a Sheva) while its Holam drops out and the YHWH label fades. Then Adonay slides away, leaving its reading, and יְהוָה moves back to the middle with it. A replay fades the reading out and the label back in first. That page then shows אֲדֹנָי יהוה, God's name with no vowel marks and a question mark under it (`adonay-yhwh.png`), to ask how it's read after *Adonay*, and the answer, the `adonay-elohim` demo (`AdonayElohimDemo`), with a Play button the same way. It starts on אֲדֹנָי `adonay` "my Lord" and יהוה labelled YHWH. Adonay slides out as God's name moves over and אֱלֹהִים `elohim` "God" slides in beside it; its Hataf seggol and Hirik glide under God's name, its Holam drops out and the label fades; then Elohim slides out, leaving its reading, God's name moves back with it and Adonay slides back in, ending on אֲדֹנָי יֱהוִה `adonay elohim` with God's name's vowel marks and the vowels they stand for in red (Adonay's stay in ink, since it's read as written). Both demos share their marks, keyframes and Play button (`src/components/wordDemo.tsx`), and with reduced motion are just their finished pictures. Then come the 16 words of Genesis 1 and Psalms 1 and 2 that have one, to sight read with their vowels (`src/data/exceptionWords.ts`; two words with a kamats katan, לְאָכְלָה and קָדְשִׁי, are left out, since the silent Sheva that gives them away waits for the syllable lessons). A Patah read after its letter (`ruẖa`) is "Close!" with a note that it goes first (`quiz.word-furtive`, `findFurtiveSwap`), a kamats katan read `a` is the usual one-vowel "Close!" naming Kamats katan, and the divine name typed by its letters (`yhvh`, `yehvah`, `jehovah`) or as *HaShem* or *the LORD* gets a note and another try (`quiz.word-divine-name`). Since it's read as another word, it gets no letter-by-letter breakdown, and its note shows only `adonay`. It unlocks with Review: Vowel Marks. Last comes *Practice: Sight Reading Vowels 2* (`sight-reading-vowels-2`), Sight Reading Vowels' words and the exceptions together, five rounds to complete like the others. Its first four rounds ask four of the 16 exceptions each, dealt in turn so each round gets a mix (`earlyRounds` in the outline), so all of them come up before it's complete; the rest of those rounds, and every round after, are drawn by how often words occur, as usual. Its intro shows the `sight-reading?vowels=yes` demo reading יַצְלִיחַ `yatsliaẖ`, whose furtive Patah's `a` comes before the `ẖ` (the demo reads the exceptions as well as Sight Reading Vowels' words).
  - **1.5 Syllables:** *Syllables* (`syllables`), a reading lesson on how a word splits into syllables, in three pages: why syllables matter (they're what tells a vocal Sheva from a silent one, a kamats katan, and a doubling dagesh), the two rules (every syllable starts with one letter and has one vowel; open and closed syllables; Alef and Ayin count as letters; וּ "and" is the one syllable that starts with a vowel), followed by a true/false quiz, and how to split a word, vowel letters and a silent Alef included. Its pages show words split with the `syllables` demo (`demo:syllables?word=הָאָרֶץ`, a word from Sight Reading Vowels' bank, `SyllablesDemo`). It ends with a syllable split (below) on eight words with no Sheva, hataf vowel or doubling dagesh, so every syllable closes at the end of its word (those wait for the next lessons), then an open or closed practice (below) on eight more, the other way round.

A section with no lessons yet shows "Coming soon".

**What's next** ("Up next" in Lessons) is the first unfinished lesson after the furthest one finished, so someone who skips ahead carries on from there rather than being sent back to what they skipped. Once the last lesson is finished, it's the first one still unfinished. If that one is locked, it's the closest open, unfinished lesson before it, not counting practices; with none, the practice that opens it. Home shows what's next as its lesson card, or, when it's a practice, as the practice card with no lesson card beside it. Once every lesson is finished, the lesson card says so (`home.all-done`). Otherwise **the practice card** shows the furthest open practice the learner has done a round of, so there's none until they've done one. Both are `nextLesson` and `nextPractice` in `src/engine/lessons.ts`.

**Practice** (`/practice`) shows the practices (words lessons) the learner has unlocked, and the top bar shows it once there's at least one. The recommended one comes first, as a big card like Home's: the practice Home shows, or when Home shows none, the furthest one unlocked. The card shows its record (`PracticeStats`): rounds done, the fastest round's letters a minute, and the words and letters read so far (letters only, for a letters practice), the same as the practice's intro shows. Reps and speed only, never how many were right. The rest follow under "Other Practice Sessions" as tiles like the ones in Lessons, in course order, each with its rounds ("Done · 3 rounds"). While some are still locked, a line under them says to get farther in the class to unlock more (`practice.more`). A practice is unlocked when it's open (whatever it `requires` is complete) and the learner has got to it: the lesson just before it in the course is complete, or they've already done a round of it. The practice Home shows counts as unlocked too, so the two never disagree. So Sight Reading Letters unlocks with Review: Alef to Tav, Sight Reading Words with Sight Reading Letters, and Sight Reading Letter Variants with Review: Letter Variants (`unlockedPractices` in `src/engine/lessons.ts`). Unlock all lessons (below) shows every practice. Typed in before any is unlocked, the page says practice opens up as you go (`practice.none`).

A lesson can wait for an earlier one: `requires: '<lesson id>'` in the outline (`src/data/course.ts`) keeps it locked until that lesson is complete. Sight Reading Words requires Sight Reading Letters, and every Diacritics lesson requires Sight Reading Words. A locked lesson shows a lock and "Locked" in Lessons. Opening it shows its first page blurred behind a card ("Opens after Sight Reading Words", with the rounds done and a button to go there; copy in `lesson.locked`). For testing, **Unlock all lessons** (bottom right, beside Edit copy) opens every lesson in this browser without changing any progress. It shows in `npm run dev` and in the PR previews, which build with `VITE_DEV_TOOLS=true`; production builds leave it out. While it's on, a reading page that asks something (a quiz, practice or sight reading) also has **Next page** beside it, to skip ahead without doing it, as it always does in `npm run dev` (its tooltip is `lesson.skip-ask`). A time through a lesson that skipped something isn't a finish: the last page just leaves the lesson without marking it complete, so testing changes no progress.

There are five kinds of lesson:

- A **reading** lesson is pages of text. A page can be followed by a true/false quiz, a practice on a few letters, or a few words to sight read (see [A lesson](#a-lesson)). Finishing the last page, or what follows it, completes it.
- A **letters** lesson starts with an introduction, then one page per letter (shape, name, sound, Hebrew name with audio, and a tip for telling it from look-alikes). Each letter page is followed by a quick check: pick that letter by its name from four. A letter with two sounds (ב, כ, פ, ש) then has two typed steps: "Type one of them", either transliteration, then "Now type the other one" (`checkSteps`, `readingsLeft`). Typing the first one again, the letter's name, or vowels gets a note and another try. Getting a step wrong goes back to the letter's page, and from there back to that step; getting it right moves on. Then comes a summary of its letters. Once the lesson is complete, the letter pages skip the quick check: **Next letter** is the default, and **Quick check** beside it still asks.
- A **vowels** lesson is a letters lesson for vowel marks: a page per vowel mark (each on Alef, the mark in red, with its Hebrew name, which starts with that mark: קָמָץ), a quick check that picks it by its name, then, in a lesson that teaches more than one quality (the i and e vowels), asks its quality (one of the lesson's, `i` or `e`: its `vowelClass` in `alphabet.ts`, `Lesson.qualities`), then its length (Long, Short or Extra-short, its `kind` there; the page shows both), a summary ("Your vowels") and the same practice, with a round of quality questions (when the lesson asks them) and a round of length questions before the typed ones (`VOWEL_DIRECTIONS`). A letters or vowels lesson can also have a true/false quiz on its intro (a `## Quiz` right after it), asked before the first letter's page, the way a reading page's quiz is (`pageWays`; Sheva has one). Until the lesson is complete, its intro offers no Skip to practice, and a time through that skipped the quiz for testing doesn't complete the lesson. A missed quality or length shows every vowel mark in the lesson with its own, so the difference is right there. Quizzes show the mark in black, since red there means a miss. Its wrong answers are the eleven vowel marks Vowel Marks introduced, look-alikes first (`LOOK_ALIKES` has the vowel groups too), and vowel marks never turn up among the letters'. Its practice's typed questions are a syllable to read instead of the mark alone, which would just be its vowel: the vowel on a random letter it goes on (`syllablesOf`: ב כ פ with and without their dagesh, ש as Shin or Sin, a hataf vowel only on א ה ח ע), typed letter then vowel (בַּ `ba`; on a silent letter, just the vowel, `a`, or `'a`). A missed syllable comes back as the same syllable. Just the letter (`b`: every practice before this was letters only), just the vowel, or a name gets a note and another try (`syllableSlip`). A miss shows how it reads, letter then vowel; it's "Close!" when the letter's right and the vowel isn't, or the vowel's right and the letter was read as a look-alike (`syllableMiss`).
- **Practice** is multiple choice, both ways: name each letter, then pick each letter by its name. Wrong answers are mostly look-alikes (ד/ר, ה/ח/ת, ו/ז/ן…). A miss shows both letters side by side and comes back 3 questions later. The lesson is done when every question has been answered correctly. The counter shows which question this is, out of all the questions so far plus those left, so a question that comes back adds one to the total; it moves forward with every answer and never shows a score. The true/false quiz counts the same way.
- A **review** lesson asks each letter taught earlier in its section once (or from its `reviewFrom` lesson on), in a random one of the three ways. That's the letters lessons' letters, and the letters a reading page's practice taught, as it taught them (ב as Vet once Dagesh has taught בּ), which also stand in for the bare letter among the wrong answers. `asks` in the outline narrows the ways: Review: Alef to Tav asks only names and letters, since Sight Reading Letters, straight after it, has the typing. With `vowels: true` in the outline, a review asks about the vowel marks its section's vowels lessons taught instead, every one each way, a round per way: name it, then read it on a letter (`VOWEL_REVIEW_DIRECTIONS`). Its file can have a "## Vowel Chart" section, the instructions for the chart exercise asked before the questions.
- A **words** lesson is a practice to repeat as often as you like, in rounds of 10 words at first, then more as the rounds go on: 15 from round 3, 20 from round 6 and 25 from round 11 (`ROUND_SIZES`, `wordsInRound`). A practice with `roundSize` in the outline keeps every round at that many instead. Each word is shown without vowels and asked once, shortest first and, at the same length, most common first. A practice with `wordOrder: 'shuffled'` in the outline (Sight Reading Letter Variants) asks each round in a random order instead, and its two planned rounds are dealt out by how common the words are rather than split into an easier and a harder half, so the same short words don't open every round. You type each word's transliteration letter by letter (אלהים → `'lhym`), with buttons under the box for `'` (א ע) and `ẖ` (ח). Case, spaces, curly apostrophes and `ḥ` for `ẖ` are all accepted. A letter with two sounds can be written either way, as the lessons teach it (`taught` in `alphabet.ts`): ב `b` or `v`, כ `k` or `kh`, פ `p` or `f`, and a bare ש is Shin, `sh` or `s`. The final forms ך and ף have one sound, `kh` and `f`. An "I don't know" link under Check shows the answer straight away ("Here's how it reads"); it counts as missed. Every answer shows the word and its transliteration (as the answer read it: `vr'shyt` stays `vr'shyt`; `asRead`), then the word letter by letter, with each letter marked: a check if the answer read it right, otherwise what was typed for it, and over that every way the letter is written (`s/sh` for ש, the one typed first) (`readLetters` lines the answer up with the letters, taking the split that misreads the fewest letters: a letter read as another whole letter or left out counts once, anything else more, so `tsl` for על reads ע as `ts` and ל right). Under that is a note for each letter that wasn't read right: its name (with audio), transliteration and pronunciation, and, for a near miss, why (below). After "I don't know" there's nothing to mark, so it shows just a note for every letter. Each letter a word didn't read right (every letter, after "I don't know") also comes back at the end of the round, on its own: "Type this letter's transliteration." It isn't announced; the counter just adds one for it (`progressThrough`). A letter already waiting isn't added twice, and one missed on its own comes back again. Its feedback is the letter's note, without the letter-by-letter row, and typing its name or vowels gets the letter lessons' notes and another try. Letters asked on their own count towards the letters read, not the words, and aren't carried into the next round, which starts with the missed words as before (`answerWord`, `isLetterQuestion`). There's no score. A missed word quietly starts the next round, until it's answered right. The first two rounds (`PLANNED_ROUNDS`) are planned (`plannedRounds`) so that between them they ask every letter and final form: letters are taken rarest first, each bringing in the most common word that has it, the most common other words fill the rounds out, and round 1 gets the easier half. A practice with `freshInPlan` in the outline gives some of the filler to words that aren't in an earlier practice's bank first (`FreshWords`), so its new words come up before it's complete. A practice with `earlyRounds` deals those words out to its first rounds instead, and plans no rounds (`roundPlan`). Missed words come back in place of the filler, never the words a letter depends on. After that, each round is fresh words from the word bank, more common words more often: in proportion to the square root of how often each occurs (`FREQUENCY_ROOT`, `pickWords`), or another root given as `frequencyRoot` in the outline (Sight Reading Letter Variants takes the cube root, so rare words come up more). The bank is Genesis 1 and Psalm 2 together; Genesis 1 alone has no ס. An answer that is the word read aloud, right apart from vowels (`tov` for טוב, `bereshit` for בראשית: vowels anywhere, ו as `o`/`u`, י as `i`/`e`, א ע ה silent; `isRightWithVowels`), isn't checked: a note says the letters are all there but the practice is letters only, and they try again. An answer with vowels and a misread letter too (`hayah` for חיה) is checked as usual, with the vowels left out when marking the letters. Nor is an answer with the letters read left to right (`myhl'` for אלהים, each letter as written, the order reversed; `isReadLeftToRight`): a note says the letters are all there, but Hebrew goes right to left, and they try again. A wrong answer that is right except for one letter read as a look-alike (`hyh` for חיה, ח read as ה; groups from `LOOK_ALIKES`) says "Close!", and that letter's note shows the two letters big and side by side, with their names and transliterations ("You read it as Vav:" י `y`, ו `v`), and a one-line hint for telling them apart, from [src/content/look-alikes.md](src/content/look-alikes.md); it still counts as missed. So does a Yod typed as the apostrophe it looks like (`'mym` for ימים): "Close!" and, in Yod's note, that י is a letter, `y`. Every look-alike pair the practice can spot needs a hint there (a test checks), so adding a group to `LOOK_ALIKES` means writing its hints. The end of each round says how much was read and how fast ("You sight read 35 letters in 2 minutes. That's a rate of 18 letters a minute!"): every word answered counts, right or not, except "I don't know"; each word is timed from appearing to its answer, at most 2 minutes (`answerWord`, `lettersPerMinute`). It's how many reps, not how many right. Under that: "That's your best (2nd best, 3rd best) performance!" when the round's speed ranks in the top three of the rounds before it (`readingRank`; not after a first round, nor for a round of fewer than 10 letters), and the totals, "You have sight read 120 words and 412 letters." The totals and the three fastest rates (`ReadingTotals`, `addReading`) are kept in the practice record's `reading`, which syncs with it; records from before it was kept start from zero, and a count that isn't a number (NaN, saved as null) counts as zero rather than spoiling the totals. Once the lesson is complete, the round's end also says "You've done 6 rounds. Your best performance is 83 letters a minute." Five rounds complete the lesson (`ROUNDS_TO_COMPLETE`, or `roundsToComplete` in the outline); the lesson intro shows how many are done ("2 of 5 rounds done"), with the best speed and the words and letters read so far (`PracticeStats`). After that, every round is extra practice, and Lessons and Home count them ("Done · 5 rounds"). Rounds and missed words are saved and synced like card progress.

  With `vowels: true` in the outline (Sight Reading Vowels), a words lesson reads its words with their vowel marks (`pointedWordItem` in `src/engine/pointedWords.ts`). Each letter is shown and typed with its vowel (בָּרָא `bara`), and the breakdown is a letter and its vowel at a time. Its bank (`src/data/vowelWords.ts`) is every word of Genesis 1 and Psalms 1 and 2 as pointed in the Westminster Leningrad Codex, without accents or meteg, and each entry says whether each of its Shevas is vocal (`v`, shown and typed `e`), silent (`s`, hidden) or could be either (`m`, shown, and right typed `e` or not); a test checks every Sheva has one. Until the syllable lessons teach them, it hides what it can't yet explain: a silent Sheva, a dagesh that only doubles its letter or doesn't change its sound (only ב כ פ keep theirs), and a mappiq. It takes either reading where the letters don't settle it: Hirik, Tsere or Seggol with a yod after it typed with the `y` or without (`elohim`, `elohiym`), a silent final ה typed `h` or not, a silent א or ע typed `'` or not, and a doubled letter typed once or twice (`hamayim`, `hammayim`). Words it can't read right yet are left out: a furtive Patah (רוּחַ), a kamats katan (כָּל), and the divine name. The letters alone, the way every practice before it was typed (`brshyt`), get a note that the vowels count here and another try (`quiz.word-letters-only`, `isLettersOnly`). A word right but for one vowel is "Close!" and names that letter's vowel mark and how it's read (`quiz.word-vowel-slip`, `findVowelSlip`); a letter read as a look-alike with its vowel right gets the two bare letters side by side and their hint in its note, as in a word without vowels (`findPointedMixUp`, `mixUpReading`). A missed letter doesn't come back on its own, since its vowel is part of the question. The same reading handles the exceptions, for Vowel Mark Exceptions: a Patah under a final ח, ע or הּ after a vowel that isn't an *a* is a furtive Patah, typed before its letter (רוּחַ `ruaẖ`); a Kamats written U+05C7 (ׇ) in the bank is a kamats katan, shown as a Kamats and typed `o`; and יְהוָה is one part, `adonay` (or `adonai`, either with a leading `'`). A reading page's sight reading reads a word from `EXCEPTION_WORDS` this way. A word whose vowels settle which of its unpointed meanings it is (מַלְכִּי "my king", not "kings of; my king") has its own gloss in `POINTED_GLOSSES` in `src/data/glosses.ts`, looked up first.
- Finished lessons are marked in Lessons and saved (and synced) like card progress. **Keys:** `1`–`4` answer · `Enter` next/continue · `S` audio · `Esc` leave.

## Addresses

Every screen has its own address, so the browser's Back and Forward, reloading, bookmarks and links all work. The paths are in [src/router/routes.ts](src/router/routes.ts) (`resolveRoute`, `routePath`), and the History API side in [src/router/router.tsx](src/router/router.tsx), with the timing of going back (and its tests) in [src/router/history.ts](src/router/history.ts).

| Path | Screen |
|---|---|
| `/` | Home: the next lesson and practice. The sign-in screen, when signed out |
| `/lessons` | Lessons: the course |
| `/practice` | Practice: the practices unlocked so far. In the top bar once there's one |
| `/reference`, `/reference/<table>` | Reference: Alphabet, or `nouns`, `verbs`, `possessive`, `object`. Not in the top bar |
| `/legacy` | The flashcard decks. Not in the top bar |
| `/legacy/<deck>?group=<word>` | A deck, with its drill chip in `group` |
| `/legacy/<deck>/study`, `/legacy/<deck>/practice` | A study session, or Practice all |
| `/lessons/<lesson id>` | A lesson's intro, or its lock card while it's locked |
| `/lessons/<lesson id>/<page>` | Page 2 on: a reading page, a letter's page, then the summary |

- **Lesson pages.** A lesson's pages are numbered as it shows them ("Page 2 of 3"), the intro being page 1 and the bare lesson address (`lessonPageCount`). A reading lesson has a page per section of its file; a letters lesson a page per letter, then the summary; a review or words lesson is the intro alone. A quiz (or a page's practice or sight reading), a letter's quick check, practice and the end screen aren't pages: each keeps the address of the page it follows (`pageOf` in `src/engine/lessons.ts`), so a reload in the middle of one shows that page, and Back from one goes to the address before that page's. For one on the intro (a quiz straight after the intro, a words lesson's practice and end screen) that's the screen the lesson was opened from, so Back leaves the lesson. The lesson's own Back button goes back in history when the page before is where it came from, so it and the browser's agree, and `Esc` from any page goes back past all the lesson's pages to the screen it was opened from. Opening a lesson at a later page skips the quick checks before it; that's fine, since completion comes from the practice at the end.
- **Nothing in memory goes in the address.** A quiz or a practice round in progress starts again from its start on a reload. A study session's cards are kept with its history entry, so Back and Forward (and a reload) return to the same session, less the cards already graded (once they all are, it's planned afresh as a new session); one opened from a link plans its cards then.
- **Up and back.** `Esc` goes up a level (Lessons, Practice, Reference and the deck list to Home, a lesson to Lessons, or back to Home or Practice when it was opened from there, a session to its deck, a deck to the deck list), and so do the top bar's links and the app's name when they lead there (`upTargets` in `src/router/routes.ts`); there's no Back button in the bar. When that's where the screen was opened from, as it usually is, they go back in history rather than adding an entry. Choosing a drill chip, or a link to the screen already showing, replaces the address rather than adding one. Opening Settings adds an entry at the same address, so Back closes it and Forward opens it again. A press or click while a Back is still on its way waits for it to land, and then acts on the screen it landed on.
- **Addresses that name nothing real** (a renamed or removed lesson, which goes to Lessons, a deck that doesn't exist, `/flashcards`, a trailing slash) are replaced with the nearest real screen, so Back never returns to them. A page number the lesson doesn't have goes to its intro. Renaming a lesson ID breaks links to it as well as its progress.
- **Onboarding** replaces the address it opened on with `/lessons/welcome`.
- The tab title names the screen ("Alef to Dalet · Learn Biblical Hebrew"). Back and Forward put a screen back where it was scrolled when it was left; after a reload, screens open at the top.
- Firebase Hosting (`rewrites` in `firebase.json`) and Vite's dev and preview servers answer every path with `index.html`. The static folders (`/audio`, `/images`, `/animations`) and the dev server's `/__copy` aren't screens: no route may start with them. Pictures in lesson files are linked as `images/...` and served from the site's root whatever the page's address (`imageSrc` in `src/copy/render.ts`).

## Studying

- **Decks:** Letters, Vowels, Basic nouns, one deck per conjugation (Qal perfect, Qal imperfect), Possessive suffixes, Object suffixes. Verb and suffix decks have filter chips to drill a single word.
- **Study** = cards due now plus up to *N* new cards (N is set in Settings, under the gear in the top bar). Grades: **Again** (back to box 0; the card returns 3 cards later in the same session), **Good** (+1 box), **Easy** (+2 boxes). Boxes 1–5 are due after 1, 3, 7, 14 and 30 days.
- **Practice all** goes through every card in the selection and never changes the schedule.
- Forms with the same spelling (תִּקְטֹל = 3fs and 2ms) are one card listing every parsing.
- **Alphabet decks:** Letters has one card per letter shape: the 22 letters, the 5 final forms, שׁ and שׂ, and each begadkefat letter with and without dagesh lene. Vowels shows each vowel point (and vowel letter: ִי ֵי ֶי וֹ וּ ָה) on בּ, so it reads as a syllable (בַּ ba); hataf vowels are shown under א. On these cards the audio is the answer (the letter's Hebrew name, the vowel's syllable), so the play button, `S` and auto-play wait until the answer is shown.
- **Keys:** `Space` reveal · `1`/`2`/`3` grade · `S` play audio · `Esc` back.
- The decks are at `/legacy`, out of the top bar (see [Addresses](#addresses)).

## Transliteration

Transliteration everywhere in the app follows the Academy of the Hebrew Language's **2006 romanization rules**: v, kh, f and ẖ, ts, sh, and plain a e i o u without length marks. The full mapping and rules are in **[docs/TRANSLITERATION.md](docs/TRANSLITERATION.md)**. Follow it for any new `translit`.

## Syncing between devices (optional)

Progress is always saved in the browser. To sync it between devices, sign in with Google; the data goes to Firebase (Firestore). Setup, hosting and deployment are covered in **[docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md)**. With sync set up, a signed-out device shows only a fullscreen sign-in screen, and every address goes to it (see [Onboarding](#onboarding)). Without the `VITE_FIREBASE_*` settings the app runs local-only and shows no sign-in screen or button.

## Editing text (copy)

The app's prose lives in Markdown files under **`src/content/`**, and is rendered as Markdown (bold, italics, links, lists). Hebrew in it is set in the Hebrew font automatically.

| File | What it holds |
|---|---|
| `sections/<section id>.md` | A section's `# Title`, then an optional description shown under it in Lessons |
| `lessons/<lesson id>.md` | One lesson: `# Title` and its first page. Then, for a reading lesson, a `## Page heading` section per further page; for a letters lesson, a `## א` section per letter taught (in teaching order) holding that letter's tip |
| `notes/letters.md`, `notes/vowels.md` | Notes on the Letters and Vowels cards, under `## <letter>` / `## <vowel name>` |
| `notes/nouns.md`, `notes/possessive.md` | Notes on the noun and possessive-suffix cards, under `## <noun>` |
| `letter-history.md` | The alphabet family tree's text: each alphabet, and each letter family's story |
| `sound-changes.md` | The sound changes demo's notes, one for each point in a word's history, under `## <word>: <stage>` |
| `ipa.md` | What each IPA symbol in the sound changes demo means, with a Wikipedia link, under `## <symbol>` |
| `ui.md` | Sentences around the interface (sign-in screen, lesson instructions, quiz prompts…), under `## <key>` |

**Edit them in the app:** with `npm run dev` running, click **Edit copy** (bottom right). Every editable block gets an outline. Click one to edit its Markdown with a live preview, then **Save** (`⌘↵`). The change is written to the file and appears in place. Or edit the files directly; the running app updates the same way.

Rules for the files:

- `#` (the title) and `##` (sections) give the file its structure, so copy can only use `###` and smaller headings. The editor refuses `#` and `##` lines.
- The code finds a section by its heading. Change the text under a heading, not the heading itself (except to rename a lesson's letter on purpose). `npm test` catches a note heading that doesn't match any card.
- Raw HTML isn't rendered; it shows as text.
- Images go in `public/images/` and are linked as `![alt text](images/name.png)`. Put line art on a transparent background (diagrams, text) in `public/images/ink/` instead; the app flips those to light ink in dark mode. Large text images for lessons, including the red-diacritics kind, are made by `npm run images` (the texts are listed at the top of `scripts/render-text-images.mjs`; `npm run images -- <file>.png` remakes just one).
- A demo drawn by the app goes in a paragraph of its own as `![what it shows](demo:name)`, with the alt text describing it for screen readers. The demos are listed in `src/components/demos.tsx`:
  - `sight-reading` is the Sight Reading intro's אלהים → `'lhym`. It plays once when it comes into view, has a Replay button, and stays still with reduced motion. `demo:sight-reading?word=הכּוֹכבים` reads another word; a word with marks reads a bare ב כ פ as Vet, Khaf and Fe, and keeps its marked letters (כּ, וֹ) in red throughout. Adding `&vowels=yes` reads a word from Sight Reading Vowels' bank the way that practice does, a letter and its vowel at a time (`demo:sight-reading?word=הַשָּׁמַיִם&vowels=yes`: הַ `ha`, שָׁ `sha`…, `hashamayim`), each letter turning red in turn.
  - `alphabet-chart` is the 22 letters with their names and sounds. Click a letter to hear its name; Play says them all in order. `demo:alphabet-chart?letters=כלמנ` puts a lesson's letters in red, and Play then says only those. `play=no` leaves out the Play button, and `sounds=no` the sound under each letter's name (clicking a letter still says its name). The "Your letters" screen at the end of a letters lesson uses the same tiles.
  - `shin-sin` is a ש with a Shin / Sin switch that slides the dot between its right and left arms, with the letter's name (with audio), sound and card note under it. The dot is drawn on its own over a bare ש, placed where Noto Serif Hebrew puts the real dot (`DOT_LEFT` in `src/components/ShinSinDemo.tsx`); measure again if the Hebrew font changes.
  - `dagesh-alphabet` is the alphabet chart under a Without dagesh / With dagesh switch. ב כ פ are in red, and the switch turns them from Vet `v`, Khaf `kh`, Fe `f` into Bet `b`, Kaf `k`, Pe `p`.
  - `dagesh-letter?letter=ב` is one of those three letters, big, under the same switch: the dagesh fades in and out (the letter with its dagesh laid over it bare, `MarkFade`), with the form's name (with audio), sound and card note under it, like `shin-sin`.
  - `sound-changes?word=reason` is a word through history: a timeline of points in time (Latin, Old French… today), and the word as it was at the one picked, with its spelling, its IPA (big), how that sounds in English spelling, and a note from `src/content/sound-changes.md`. Picking another time shifts the IPA the way the alphabet family shifts its letters: each sound moves to its new place, turning into what it became, the stress mark slides to its new syllable, a sound that dropped out goes red and falls away (or flies into the sound it merged with), and a new one grows in. Sounds that changed since the time before stay highlighted, so it reads without the motion too (and with reduced motion, there's none). The words and their sounds are in `src/data/soundChanges.ts`: a sound keeps its `id` from one time to the next as it changes, which is how the demo knows what became what (`transition` in `src/engine/soundChanges.ts`). There are six words so far: *reason*, *knight*, *prove*, *justice*, *kokhav* and *shlomo*. A spelling in Hebrew letters is shown right to left in the Hebrew font. A sound marks what merged into it with `merges`, or the sound it split off from with `splitFrom`. A new word needs a note in `sound-changes.md` for each of its times (a test checks). With several of these demos on one page, only the first shows the hint. Each sound in the IPA is a button: picking one opens a popover above it (below, if there's no room above on screen) saying what its symbol means, with a link to the sound's Wikipedia article, from `src/content/ipa.md` (under `## <symbol>`; a long sound shows its symbol's note, then the one for ː). Like the letter trees' popover, it takes focus and closes on Escape (back to the sound, without leaving the lesson), a click outside it, picking the sound again, or a change of time. Every symbol a word shows needs a note there, and a note no word uses is flagged (a test checks).
  - `vav` is a big ו under a Vav / Holam vav / Shuruk switch: the dot slides between the top (וֹ, `o`) and the middle (וּ, `u`), and fades out for Vav (ו, `v`) and back in where it was, with the same name, sound and note under it. Like `shin-sin`, the dot is drawn on its own over a bare ו, placed where Noto Serif Hebrew puts each real dot (`DOT` in `src/components/VavDemo.tsx`); measure again if the Hebrew font changes.
  - `letter-trees?letters=AEIOU` is the family tree of each letter given, one at a time with a switcher above them when there's more than one: English letters, or Hebrew ones (`letters=ו`), each tree with that letter picked. Tapping a letter in a tree opens its facts in a popover. A hint above says so (`trees.hint` in `ui.md`, or `trees.hint-one` for a single tree).
  - `letter-card` is a tour of Bet's card, as the lessons show it. The numbered list written straight after it is the tour's steps, seven of them: an opening step, then one for each part of the card in order (name, letter, pronunciation, transliteration, notes), then a closing step. The opening and closing steps show in the card's top-left corner; the others point at their part. Only demos listed in `DEMOS_WITH_STEPS` (`src/copy/render.ts`) take a list this way; after any other demo, a numbered list is an ordinary list.
  - `scroll-tour` is the same kind of tour on a photo of Psalm 118 in the Great Psalms Scroll (11Q5, public domain, from Wikimedia Commons), which writes God's name in Paleo-Hebrew among square-script letters. `?tour=` picks which tour. The default, `paleo-hebrew`, has five steps: an opening step, then one each for a line of square script, the Paleo-Hebrew YHWH beside it and a line with it twice, then a closing step. `vowels`, in the Abjads and Diacritics lesson, rings טוב, לעולם and חסדו, written with no vowel marks, then the whole phrase they're from ("for he is good, for his love endures forever"). A ring moves over the photo and dims the rest, and the step's text sits on the photo beside the ring, pointing at it, like the card tour's. Where the photo is too small for every step's text to fit on it (a phone), the text goes under the photo instead, with no arrow, as tall as the longest step. What each tour's steps ring is `SCROLL_TOURS` in `src/components/ScrollTour.tsx`, in the photo's pixels; a step that rings nothing has its text in the photo's top-left corner. Both tours share their stepping and buttons (`src/components/tour.tsx`), and `npm test` checks that each has one list item per stop.
  - `abjad-steps` is how an abjad works, in four steps on one sentence, אני אוהב לקרוא ספרים ("I love reading books"), in the Abjads and Diacritics lesson. It starts as letters only. Then each letter's transliteration pops out under it and they line up left to right (`'ny 'vhv lkrv' sfrym`). Then the vowels pop in, in red, to make how it's said (`ani ohev likro sefarim`). Last, the vowels fly up onto the Hebrew and become its vowel marks, in red (the pointed letter in red with the bare letter laid over it). The numbered list written straight after it is the four steps' text, shown under the sentence with the tours' buttons (`src/components/tour.tsx`). It starts with the sentence in the middle, which rises to make room. Every change of step animates: going back one step plays that step in reverse, and a jump (Start over, or a dot further away) fades from one to the other. With reduced motion, the step just shows. The sentence, letter by letter, is `ABJAD_SENTENCE` in `src/components/AbjadSteps.tsx`, and `npm test` checks that it spells the same sentence at every step and that the list has four items.
  - `letter-sounds?word=yom` steps through which sound each letter of a word stands for, and how that changed while the spelling stayed put, like `abjad-steps` (the same buttons, ← and →, and text under it from the numbered list after it). For יום: the letters only; then each letter's sound pops out under it with an arrow from the letter, and the sounds line up left to right (*ywm*), so the arrows cross; then the vowel no letter writes pops in, grey (*yawm*); then the next point in time, where each sound moves to its new place and the arrows follow: the *a* flies into the *w*, which turns into an *o* (*yom*). The letter whose sound changed (`red`), its arrow and its sound are red. The words are in `src/data/letterSounds.ts`: each point in time lists its sounds left to right, each with the letter that writes it (its index in reading order) or `null` for a vowel no letter writes, and every letter needs exactly one sound each time (a test checks). A sound keeps its letter from one time to the next, which is how the demo knows *w* became *o*; a vowel no letter writes that drops out merges into the sound after it (`src/engine/letterSounds.ts`). It has two steps more than the word has points in time, so יום, with two, needs four in its list (a test checks).
  - `vowel-chart` is every vowel mark (Kamats to Hataf kamats; not the vowel letters like וֹ), in red on Alef, as tiles like the alphabet chart's, each with its name, transliteration and sound in IPA, under a header naming the pronunciation. It steps like `abjad-steps` (the same buttons, ← and →, and text under it from the numbered list after it), and `?pronunciation=tiberian,modern` says which pronunciation each step shows; steps past the end of that list keep its last one (a test checks there's one per step). When a step changes the pronunciation, the header fades in afresh, and each sound that changed rises out as the new one rises into its place, highlighted until the next change. With no list written, it's a Modern / Tiberian switch instead (Modern first). Clicking a tile plays its vowel, in the pronunciation shown, and Play plays them all. The sounds are recordings of each vowel on its own, the ones Wikipedia's IPA vowel articles use, from Wikimedia Commons (CC BY-SA 3.0, credited under the chart: `vowels.credit`), converted to mp3 in `public/audio/vowels/`. Which vowel has which sound in each pronunciation is `VOWEL_SOUNDS` in `src/data/vowelSounds.ts`: Modern has five vowels (a e i o u, Sheva as e); Tiberian, the Masoretes' own as Geoffrey Khan reconstructs it, has seven (Kamats [ɔ], Patah [a], Tsere [e], Seggol [ɛ], Hirik [i], Holam [o], Kubbuts [u]), with Sheva said like a quick Patah [ă]. Tiberian Sheva and the hataf vowels play their full vowel's recording cut to its first 0.15 seconds (`-short.mp3`), so they sound clipped. The speaker plays them by key (`speaker.addSounds`), with no speech synthesis to fall back on.
  - `vowel-groups` is the vowel chart's tiles with its Modern / Tiberian switch, plus two on/off switches that sort them the way grammar books do (`?quality=a` starts it sorted by both quality and length, with that group's tiles tinted red, like a lesson's letters on the alphabet chart): Quality puts them in a row per vowel (a, e, i, o, u, then Sheva, which has none of its own), Length in a column each for long, short and extra-short, and both together make a table. The tiles slide to their new places. Each mark's group is `VOWEL_GROUPS` in `src/data/vowelGroups.ts`, which also explains why length is the grammar books' label rather than how long a vowel sounded, and `groupLayout` there places them (tested).
  - `vowel-on-letter` puts a vowel mark on a letter, on one card. It shows the two big, with the vowel in red, and how they read (`ba`). At the card's top left, the letter and the vowel mark are two small square buttons: the letter on its own, unnamed, and the vowel mark as just its dots with its name over them (under them for Holam, which sits above the letter, so where the name is shows where the mark goes). Each opens a big popover under it: the letters with the vowel on them (faded where the vowel doesn't go: a hataf vowel only on א ה ח ע, Holam on any but ו, since וֹ is Holam vav), or the vowel marks drawn the same way as the button (`VowelDots`). The arrow keys move between choices, Escape or a click outside closes it. Bet, Kaf and Pe get a Dagesh switch, and Shin a Sin / Shin one, at the card's top right. A silent letter adds nothing (אַ is `a`), and Sheva also gives its silent reading. `?vowel=Patah` picks the vowel it starts on. The reading is `syllable` in `src/engine/vowelMarks.ts`. It has no sound.

Short data stays in `src/data/*.ts`: letter names, sounds, transliterations and example words. So do button labels and headings, which are in the components.

The editor only exists in `npm run dev`. Production builds contain the copy but not the editor or its write endpoint (`scripts/vite-copy-editor.ts`, which only accepts requests from the app itself and only writes `.md` files in `src/content/`).

## Project layout

```
src/content/         ← copy (Markdown): lesson text, card notes, interface sentences
src/data/            ← content: edit these to add words
  alphabet.ts          letter and vowel cards (lessons use the letters too)
  course.ts            the course outline (sections, lessons, their order), look-alike letters
  soundChanges.ts      words traced through history for the sound changes demo
  letterSounds.ts      words for the letter sounds demo: which letter writes each sound, at each point in time
  genesis1.ts          word bank: every distinct word of Genesis 1, unpointed, with its count
  psalm2.ts            word bank: every distinct word of Psalm 2 (it has every letter, ס included)
  nouns.ts             noun cards
  verbs.ts             verbs (root + class + English)
  verbClasses.ts       paradigm templates per verb class
  conjugations.ts      conjugation IDs, English gloss rules, object-suffix hosts
  suffixes.ts          possessive suffix sets + nouns drilled with suffixes
src/engine/          ← engine: no content in here
  hebrew.ts            Unicode helpers (final forms, roots, NFC)
  template.ts          template → pointed form
  forms.ts             paradigm / suffix generation
  decks.ts             content → decks and cards (homograph merging)
  lessons.ts           outline → numbered sections and lessons; practice questions and the retry queue
  words.ts             word practice: transliterating unpointed words, answer checking, picking words
  soundChanges.ts      the sound changes demo: which sound became which between two points in time
  letterSounds.ts      the letter sounds demo: what each step shows, and which sound became which
  srs.ts               Leitner scheduling and session queue
  storage.ts           localStorage
src/engine/sync.ts     merge rules for cloud sync (newer card wins)
src/cloud/cloud.ts     Firebase sign-in + Firestore sync (loaded only if configured)
src/audio/speaker.ts   audio files + speech synthesis
src/copy/              copy files: format, loader, Markdown rendering, dev-only editor
src/router/            each screen's address: routes.ts (paths, pure), router.tsx (History API, Link)
public/audio/          recorded audio + manifest.json
scripts/browser-check.mjs  end-to-end check in real Chrome
scripts/sync-check.mjs     two-device sync check against the Firebase emulators
scripts/vite-copy-editor.ts  dev-server endpoint the copy editor saves through
tsconfig.node.json         type-checks the Vite config and that endpoint
docs/FIREBASE_SETUP.md     cloud sync setup
docs/TERMINOLOGY.md       letters and diacritics: the names this app uses
docs/TRANSLITERATION.md    the transliteration standard (Academy 2006)
firebase.json, firestore.rules  Firebase Hosting + security rules
```

## Adding content

All Hebrew is compared and stored NFC-normalized, so the order you type vowel points and dagesh in doesn't matter.

### The alphabet

In `src/data/alphabet.ts`. A letter:

```ts
{ letter: 'בּ', name: 'Bet', hebrewName: 'בֵּית', nameTranslit: 'bet', translit: 'b', sound: 'b as in "boy"' },
```

Its note goes under `## בּ` in `src/content/notes/letters.md`. A vowel gives the sign alone (`sign: 'ַ'`, or `'וֹ'` with its vowel letter). The card shows it on `VOWEL_CARRIER` (בּ), unless the entry sets `carrier` (the hataf vowels use `'א'`). `example` is a word that uses it. Cards are introduced in list order, so keep each list in teaching order.

### A lesson

Create `src/content/lessons/<id>.md`:

```md
# Kaf to Nun

The intro, in Markdown.

## כ

How to recognize כ…

## ל

How to recognize ל…
```

A **vowels** lesson (`kind: 'vowels'`) is written the same way, with a `## <vowel name>` section per vowel mark (`## Patah`), named as in `alphabet.ts`, where the vowel needs its `hebrewName` (for the audio) and `nameTranslit`. A letters or vowels lesson can start with a `## Quiz` (written as in a reading lesson, below) as its first section: it asks about the intro, before the first letter's page. Any other quiz, practice or sight reading section in these lessons stops the app with an error, since it would be read as a letter.

Then add `{ id: '<id>', kind: 'letters' }` to a section in `src/data/course.ts`, where it sets the lesson's place. The ID is saved when the lesson is finished; renaming it loses that lesson's progress (see CLAUDE.md). Each `##` letter must exist in `alphabet.ts`, which supplies its name, sound and audio. `kind: 'review'`, with a file that has no sections, makes a review of every letter taught earlier in the section. Add easily confused letters to `LOOK_ALIKES`; practice prefers them as wrong answers. `kind: 'words'` with `words: <a word bank>` (like `GENESIS_1` in `src/data/genesis1.ts`, a list of `{ word, count }`; `mergeWordBanks` combines several, adding up the counts of shared words), and a file with no sections, makes a word practice; every word must be bare letters, with no points, unless the lesson has `vowels: true` (above), whose bank gives each word's Shevas too. `roundsToComplete` changes how many rounds complete it. A bank of single letters (`letterBank`) makes a letters practice instead, like Sight Reading Letters: every round asks every letter, in a random order (`startLetterPractice`), each as a letter on its own, as in a word practice when a missed letter comes back, and only letters count towards the reading totals.

A **reading** lesson (`kind: 'reading'`) uses the same file format. The text after the title is the first page, and each `## Heading` starts another page. To give page 1 its own heading too, put no text before the first `##`: that section becomes page 1. A `## Quiz` section is not a page: it holds true/false questions about the page just before it, asked straight after that page (before the next one) until every one is answered correctly. A lesson can have one after each page. Section headings in a file must all differ, so give each one a name, like `## Quiz: Abjads and Diacritics`; anything after `Quiz:` is just a label.

```md
## Quiz: Reading direction

- True: Hebrew is read from right to left.
- False: Every Hebrew letter is a vowel.
  An optional explanation, indented under its question, shown after answering.
```

A line that isn't in this format stops the app with an error naming the line, so mistakes show up at once.

Besides a quiz, a page can be followed by a **practice** or by **sight reading**, written the same way (anything after the colon is a label). Several sections in a row after one page are asked in turn, here the practice and then the sight reading; two of the same kind in a row are refused, since they'd be one section:

```md
## Practice: Shin or Sin

- שׁ
- שׂ

## Sight Reading: Shin and Sin

- שׁמים
- עשׂה
```

- `## Practice` lists two or more letters, each a card in `alphabet.ts`. It asks each one the three ways a letters lesson's practice does (name it, pick it by its name, type its transliteration), with the other letters in the list as the only wrong answers, and a missed question comes back 3 questions later. Each letter is taken as its own card, with one sound and its own name: שׁ is Shin `sh`, בּ Bet `b`, and a bare ב Vet `v` (a bare ש has no card of its own, so it's Shin, `sh` or `s`). Vav as a vowel letter has a card too, for the lessons only (`vowelLetters` in `alphabet.ts`, with its name, transliteration and sound from the vowel's entry): וֹ Holam vav `o` and וּ Shuruk `u`. The course reads `courseLetters`, the letters and these two; the Letters deck and the reference table keep to the letters. A miss shows the letter's note from `notes/letters.md` as its tip.
- `## Sight Reading` lists words, asked in that order, each typed letter by letter as in Sight Reading Words, with the same feedback: a missed word's letters come back on their own at the end. A word is bare letters, except that a letter can carry a mark whose card says how it reads: שׁ is `sh`, שׂ is `s`, וֹ is `o`, וּ is `u` (`letterClusters`, `wordItem`). A vowel letter's vowel is part of the answer (`yom` for יוֹם), so once one is in play its vowel isn't taken for sounding the word out (`hasVowels` with the letters in play, `isRightWithVowels`, `readLetters`). An answer sounded out with other vowels still gets a note and a retry; when any of the section's words has a vowel letter, the note says a vowel only goes in where a dotted Vav spells one (`quiz.word-vowel-letters`) instead of "leave the vowels out" (`quiz.word-vowels`). Reading one as the other is a look-alike near miss ("Close!"). Once a practice has taught a letter's dagesh form (בּ), a bare ב in any later sight reading is read as written too: Vet, `v` only, since there's no dot (`asWritten` in `buildCourse`, `letterTable`). Before that, and in Sight Reading Words, it's still `b` or `v`. A word's meaning is its unpointed spelling's, from `src/data/glosses.ts`. Nothing here counts towards the Sight Reading totals.
- `## Sounds` lists two or more letters with two sounds each, as the Letters lessons first taught them: ב `b`/`v`, כ `k`/`kh`, פ `p`/`f`, a bare ש `sh`/`s` (anything else stops the app with an error). Each one asks "What two sounds does this letter make?" (`quiz.sounds-prompt`) with four sounds to pick from: its two and two of the other letters' (`soundOptions`). Picking two enables Check. Both right is "Correct". One right is a near miss, "Close!", and neither is "Not quite"; either way the feedback says the letter's two sounds and, for each wrong pick, whose sound it is ("You picked `kh`, one of Kaf's (כ) sounds"). A missed letter comes back 3 questions later, quietly, adding one to the count (`advanceSounds`).
- `## Syllable Split` lists words with their vowel marks, each read the way Sight Reading Vowels reads it (a word from its bank brings how its Shevas are said, and its meaning). Each is shown as its letters, each with its vowel, with a gap between each two (`split.prompt`); tapping a gap, or pressing its number, splits the word there, and Enter checks. A new syllable starts at each letter with a vowel that's said, or with Holam vav or Shuruk after it; a letter with no vowel goes with the syllable before it, closing it, or as a vowel letter or silent Alef, leaving it open (`splitWord` in `src/engine/syllables.ts`). It's laid out like Sight Reading: the word sits in a box where the text box goes, which stays as it was split and turns green or red after Check, with Continue under it and the feedback under that. The feedback says how the word reads with a dash between its syllables (`ha-'a-rets`, `splitTranslit`), then shows its letters on tiles with a line and a mark at each split: right (green, ✓), extra (red, ✕) or missing (still a faint dotted gap, ✕) (`MarkedSplits`). Its meaning shows with a right answer. "I don't know" shows where it splits and the rule (`split.shown`, `split.rule`), and counts as a miss. One split off (missing, extra, or a letter away) is "Close!", and every split that's off gets a box saying why (`split.missing`, `split.extra-closing`, `split.extra-vowel-letter`, `split.extra-silent`). Checking a word of more than one syllable with nothing split, before anything has been split in the practice, is the task misread: a note on how to split (`split.untouched`) and another try. A missed word comes back 3 words later, adding one to the count (`advanceSplit`).
- `## Open or Closed` lists the same kind of words, the other way round: each is shown split into its syllables, each syllable a button with how it reads. A tap marks it open and the next switches it to closed and back (its number does the same; `o` and `c` mark the next one, right to left), and a marked one is blue for open, ink for closed. Check opens once every syllable is marked (`open-closed.prompt`). It's laid out like a syllable split, with the syllables in the box. Its feedback has a card for each syllable, on Sight Reading's tiles: how it reads, whether it's open or closed, and a check, or a cross with what it was marked struck through (`SyllableCards`). "I don't know" shows each one with why (`open-closed.shown`). One syllable off, in a word of more than one, is "Close!", and each one marked wrong gets a box saying how it ends: in its vowel, in a silent letter or a vowel letter (both open), or in a letter with no vowel (closed) (`markOpenClosed`, `syllableEnd`, `open-closed.*`). A missed word comes back 3 words later, adding one to the count.

Any lesson can also have a `## Complete` section: text shown on its "Lesson complete" screen, under the confetti. In the app's edit mode the screen shows an empty block for it; saving there adds the section to the end of the file. (Saving any section the file doesn't have yet adds it the same way.)

The confetti is BibleProject's Rive animation (`public/animations/bp_confetti_v004.riv`), with the component adapted from BibleProject's web app. The Rive runtime is served from this app rather than a CDN, and it's skipped for people who've turned on reduced motion.

A **section** is `{ id, lessons: [...], sections: [...] }` in `OUTLINE`, plus `src/content/sections/<id>.md` with its `# Title`. Sections are numbered by their position: the top level from 0, then 1.1, 1.2 and so on.

### A noun (one entry)

In `src/data/nouns.ts`:

```ts
{ lemma: 'לֵב', gloss: 'heart', translit: 'lev', gender: 'm', plural: 'לִבּוֹת' },
```

`plural` is optional. Use `pluralLabel: 'Dual'` for duals. A note goes under `## לֵב` in `src/content/notes/nouns.md`.

### A strong verb (one line)

In `src/data/verbs.ts`:

```ts
{ root: 'משׁל', class: 'strong', gloss: { base: 'rule', past: 'ruled' }, meaning: 'rule, govern' },
```

- Write `ש` with its dot: `שׁ` (shin) or `שׂ` (sin). The engine rejects a bare `ש`.
- Final letter forms in the root are fine (`'מלך'` = `'מלכ'`).
- `past` defaults to `base + "ed"`. Add `participle` for irregular past participles (used by passive stems later).

Every conjugation, object-suffix form, deck card, filter chip and Reference table for the verb is generated from this line.

### How templates work

A template is a pointed Hebrew word with **slots** for the radicals:

| Mark | Meaning |
|---|---|
| `1` `2` `3` (`4`) | 1st / 2nd / 3rd (/ 4th) radical. Vowels typed after the slot sit on that radical. |
| `*` after a slot | dagesh lene **if** that radical is begadkefat (בגדכפת). Put it wherever a begadkefat letter would take dagesh: word-initial, or after a silent sheva. |
| `!` after a slot | dagesh forte, always (e.g. Piel's doubled middle radical: `'1*ִ2!ֵ3'` → דִּבֵּר). |

Afterwards the engine applies final forms (ך ם ן ף ץ) and adds the silent sheva to a vowel-less final ך. Example, Qal imperfect 3ms: `'יִ1ְ2*ֹ3'` gives יִקְטֹל, יִכְתֹּב, יִזְכֹּר, יִשְׁמֹר.

Templates mix right-to-left Hebrew with left-to-right digits, so editors can display them oddly. The characters are stored in logical order: type the prefix, then the slot, then its vowel.

A template value can be a list. The first entry is the main form and the rest are shown as "also …", e.g. `'3ms': ['1*ְ2ָ3וֹ', '1*ְ2ָ3ָהוּ']`.

### A weak-verb class

Add a class to `src/data/verbClasses.ts`. Use `extends` to inherit everything you don't override:

```ts
'I-guttural': {
  label: 'I-guttural',
  extends: 'strong',
  conjugations: {
    'qal.impf': {
      '3ms': 'יַ1ֲ2ֹ3',        // יַעֲמֹד
      // …only the forms that differ
    },
  },
},
```

Then use `class: 'I-guttural'` on the verb.

### A one-off irregular form

Use `overrides` on the verb, keyed by conjugation ID (or object-suffix host ID) and PGN. Values are literal pointed forms, not templates:

```ts
{ root: 'כרת', class: 'strong', gloss: { base: 'cut', past: 'cut' },
  overrides: { 'qal.perf': { '2ms': 'כָּרַתָּ', '1cs': 'כָּרַתִּי' } } },
```

### A new stem or tense (Niphal, Piel, imperative, participle…)

1. In `src/data/conjugations.ts`, add a conjugation: an ID, stem and tense labels, the PGNs it has, and an English gloss rule:

   ```ts
   {
     id: 'niphal.perf',
     stem: 'Niphal',
     tense: 'Perfect',
     persons: PERFECT_PERSONS,
     gloss: (pgn, v) => `${SUBJECT[pgn]} was ${v.participle}`,
   },
   ```

2. Add templates for that ID to each verb class in `verbClasses.ts`, e.g. `'niphal.perf': { '3ms': 'נִ1ְ2*ַ3', … }`.

A deck ("Niphal perfect") and a Reference column appear automatically for every verb whose class has templates for the ID. A class without templates for it simply skips it.

To drill object suffixes on another form, add a host to `objectSuffixHosts` (e.g. `{ id: 'qal.perf.3fs', conjugation: 'qal.perf', pgn: '3fs' }`) and give the classes `objectSuffixes['qal.perf.3fs']` templates.

### Nouns with possessive suffixes

In `src/data/suffixes.ts`, `suffixedNouns`:

- **Unchanging stem:** `{ lemma: 'סוּס', gloss: 'horse', pluralGloss: 'horses', stem: 'סוּס', pluralStem: 'סוּס' }`. The stem gets the standard singular suffix set (`-ִי`, `-ְךָ`, …), and `pluralStem` gets the plural set (`-ַי`, `-ֶיךָ`, …). Leave out `pluralStem` to drill singular forms only.
- **Irregular noun:** give `forms.singular` / `forms.plural` explicitly (see `אָב`). Explicit forms also override single cells of a stem-based noun.

The suffix sets are `POSSESSIVE_SUFFIXES` in the same file. The leading `-` only gives the first vowel something to sit on in the editor; the engine strips it.

## Audio

Each card has a play button (`S`), and every Hebrew word on the Reference tables can be clicked.

1. **Recorded files first.** `public/audio/manifest.json` maps pointed forms to files in `public/audio/`:

   ```json
   { "קָטַל": "qatal.mp3", "יִקְטֹל": "yiqtol.mp3" }
   ```

   Keys are NFC-normalized when loaded, so they match however the points were typed. Add files word by word; no code changes or rebuild are needed (the manifest is fetched at runtime). If a file fails to load, speech synthesis is used instead.
2. **Otherwise, speech synthesis** with a Hebrew voice (`he-IL`, e.g. macOS "Carmit"; add it under System Settings → Accessibility → Spoken Content → System voice → Manage Voices). If there is no Hebrew voice, play buttons are greyed out (except for words that have files).

Chrome workarounds in `src/audio/speaker.ts`:

- Every live utterance is held in a `Set` until it ends, because Chrome can garbage-collect an unreferenced utterance and then its queue hangs forever.
- After `cancel()`, the next `speak()` waits 150 ms, because Chrome can silently drop a `speak()` issued right after `cancel()`.
- A watchdog cancels and retries once if speech hasn't started after 2.5 s. If the retry also fails, the app shows a "Speech isn't responding" notice. That points to a system-level problem the page can't fix, such as a stuck OS audio output.

In dev mode the speaker is exposed as `window.__speaker`; `__speaker.log` shows the recent request/start/end/error events.

## Tests

`npm test` checks that the Letters deck and the alphabet lessons cover every letter shape, the copy files (format, Markdown rendering, no note heading without a card), the lesson practice (look-alike wrong answers, missed questions coming back, finishing only when all are right) and the sync rules for finished lessons, then checks generated forms against textbook paradigms (full קָטַל perfect and imperfect, begadkefat in כָּתַב/זָכַר, shin dot in שָׁמַר, the full סוּס suffix paradigm singular and plural, object suffixes on קָטַל, final forms, dagesh forte, class inheritance and overrides) plus the SRS logic, and that every address resolves to the screen it names (stale or untidy ones to the nearest real screen). Comparisons are made after NFC normalization.

`npm run check:browser` (with `npm run dev` running) drives real Chrome through a multi-card study session with audio on every card, a practice session, the alphabet decks (audio held back until the answer is shown), a lesson from intro to finish (including a missed question coming back), editing a lesson intro with the copy editor (dev server only; the file is restored afterwards), the Reference tables, the decks at `/legacy`, phone width and dark mode. Speech plays out loud. Add `--no-audio` to replace speech synthesis with a silent fake, which checks the app flow only.
