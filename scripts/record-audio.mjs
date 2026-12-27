// Record Hebrew words with Avri, one of Microsoft Azure's Hebrew voices, so the app
// plays the same recording every time instead of whatever the browser's speech
// synthesis makes of it. Why Avri, and the terms it comes with: see docs/AUDIO.md.
//
//   npm run audio                  → records every word that is new or changed
//   npm run audio -- <word>…       → records just these again (pointed Hebrew, or a name: dalet)
//   npm run audio -- --all         → records every word again
//   npm run audio -- --play        → plays each word's recording, to listen through them
//   npm run audio -- --list        → lists the words and what is out of date
//
// Recording needs ffmpeg, and an Azure Speech resource on the paid tier (S0). Put its
// key in SPEECH_KEY, and its region in SPEECH_REGION if it isn't eastus. With no
// SPEECH_KEY, requests are sent without one, for a machine whose network adds it.
//
// The recordings go in public/audio/words/ as .m4a (AAC, which every browser
// plays), and public/audio/manifest.json maps each pointed word to its file, so the
// speaker plays it instead of speech synthesis. public/audio/words/sources.json
// keeps what each file was recorded from (the text, sounds, voice and speed); a word
// is recorded again only when one of those changes, so running this again with
// nothing changed does nothing. Files for words no longer in WORDS are deleted,
// with their manifest entries. Other manifest entries are left alone.
//
// Which words: WORDS below, from the app's own data and lesson copy, so a renamed
// letter or a new example word is picked up on the next run: every letter's name,
// every vowel mark's name and example word, the example words in lessons that
// have a play button, and Sight Reading Syllables' words. Add a group there to record more.
//
// Whole verses too: each verse Reading Practice: Genesis 1 reads, as one recording,
// so it sounds like a verse read aloud and not words played one after another. Its
// sounds are its words' sounds from SOUNDS, a space apart, with a | at the verse's
// main pause (the atnah). How it's read, phrase by phrase (its pace, pitch, loudness
// and pauses), is in scripts/verse-direction.mjs; a verse that isn't there is read
// with a short pause at the |. When each of its words starts is worked out
// afterwards, like a word's syllables (scripts/syllable-times.py).
//
// How each word sounds: SOUNDS below, in IPA. The voice is given the exact sounds
// rather than left to read the vowel points, which it gets wrong for some biblical
// words (it leaves out vocal Shevas and moves the stress). A new word needs a line
// there before it can be recorded. A word it still gets wrong can be given something
// else to say, in GIVEN, or have its recording edited, in WHISPERED.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { runnerImport } from 'vite';
import { VERSE_DIRECTION } from './verse-direction.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const AUDIO = join(ROOT, 'public/audio');
const DIR = 'words';
const OUT = join(AUDIO, DIR);
const MANIFEST = join(AUDIO, 'manifest.json');
const SOURCES = join(OUT, 'sources.json');

const VOICE = 'he-IL-AvriNeural';
/** How fast the voice speaks, against its own normal speed: 80%, since 100% is quick for a learner. */
const SPEED = '-20%';

/** Azure sends 16-bit mono samples at this rate. */
const SAMPLE_RATE = 24000;
/** Quieter than this (of 32768, about -56 dB) is silence. Low, so a soft last sound (the t of בַּת) isn't cut. */
const SILENCE = 50;
/** Silence kept before and after a word, in seconds. Azure leaves about 0.25 and 1, which makes a tap feel slow and leaves gaps when words play in a row. */
const LEAD = 0.05;
const TAIL = 0.2;

/**
 * How each word is said, in IPA, in the Modern Hebrew pronunciation the app teaches,
 * with every vocal Sheva as e. A dot between syllables, ˈ at the start of the stressed
 * one, and a space between words, as in the Hebrew. The letters are the ones Azure
 * takes for Hebrew: ʁ for ר, x for ח and כ, ʔ for א and ע, j for י, t͡s for צ.
 */
const SOUNDS = {
  'אָדָם': 'ʔa.ˈdam',
  'אָלֶף': 'ˈʔa.lef',
  'אֲנִי': 'ʔa.ˈni',
  'עַיִן': 'ˈʔa.jin',
  'בָּרָא': 'ba.ˈʁa',
  'בַּת': 'ˈbat',
  'בַּיּוֹם': 'ba.ˈjom',
  'בֵּן': 'ˈben',
  'בְּרִית': 'be.ˈʁit',
  'בֵּית': 'ˈbet',
  'דָּלֶת': 'ˈda.let',
  'דָלֶת': 'ˈda.let',
  'אֱלֹהִים': 'ʔe.lo.ˈhim',
  'פֵא': 'ˈfe',
  'פֵא סוֹפִית': 'ˈfe so.ˈfit',
  'גִּימֶל': 'ˈgi.mel',
  'גִימֶל': 'ˈgi.mel',
  'הָאָרֶץ': 'ha.ˈʔa.ʁet͡s',
  'הָאוֹר': 'ha.ˈʔoʁ',
  'הָיָה': 'ha.ˈja',
  'חֲטַף קָמָץ': 'xa.ˈtaf ka.ˈmat͡s',
  'חֲטַף פַּתַח': 'xa.ˈtaf pa.ˈtax',
  'חֲטַף סֶגּוֹל': 'xa.ˈtaf se.ˈgol',
  'הֵא': 'ˈhe',
  'חֵית': 'ˈxet',
  'חִירִיק': 'xi.ˈʁik',
  'חֳדָשִׁים': 'xo.da.ˈʃim',
  'חוֹלָם': 'xo.ˈlam',
  'חוֹלָם וָו': 'xo.ˈlam ˈvav',
  'אִישׁ': 'ˈʔiʃ',
  'כַּף': 'ˈkaf',
  'כַּף סוֹפִית': 'ˈkaf so.ˈfit',
  'קָמָץ': 'ka.ˈmat͡s',
  'כַף': 'ˈxaf',
  'כַף סוֹפִית': 'ˈxaf so.ˈfit',
  'קוֹף': 'ˈkof',
  'כֹּהֵן': 'ko.ˈhen',
  'קֻבּוּץ': 'ku.ˈbut͡s',
  'לָמֶד': 'ˈla.med',
  'מֶלֶךְ': 'ˈme.lex',
  'מֵם': 'ˈmem',
  'מֵם סוֹפִית': 'ˈmem so.ˈfit',
  'מִשְׁפָּט': 'miʃ.ˈpat',
  'נוּן': 'ˈnun',
  'נוּן סוֹפִית': 'ˈnun so.ˈfit',
  'פַּתַח': 'pa.ˈtax',
  'פֵּא': 'ˈpe',
  'פֵּא סוֹפִית': 'ˈpe so.ˈfit',
  'רֵישׁ': 'ˈʁeʃ',
  'רוּחַ': 'ˈʁu.ax',
  'סָמֶךְ': 'ˈsa.mex',
  'סֶגּוֹל': 'se.ˈgol',
  'שָׁנָה': 'ʃa.ˈna',
  'שְׁוָא': 'ʃe.ˈva',
  'שִׁין': 'ˈʃin',
  'שֻׁלְחָן': 'ʃul.ˈxan',
  'שׁוּרוּק': 'ʃu.ˈʁuk',
  'שִׂין': 'ˈsin',
  'סוּסֶיךָ': 'su.ˈse.xa',
  'תָּו': 'ˈtav',
  'תָו': 'ˈtav',
  'טֵית': 'ˈtet',
  'צָדֵי': 't͡sa.ˈde',
  'צָדֵי סוֹפִית': 't͡sa.ˈde so.ˈfit',
  'צֵירֵי': 't͡se.ˈʁe',
  'וָו': 'ˈvav',
  'בֵית': 'ˈvet',
  'יָד': 'ˈjad',
  'יוֹד': 'ˈjod',
  'יוֹם': 'ˈjom',
  'זַיִן': 'ˈza.jin',
  'בְּרֵאשִׁית': 'be.ʁe.ˈʃit',
  'מַבְדִּיל': 'mav.ˈdil',
  'הַמְּאֹרֹת': 'ha.me.ʔo.ˈʁot',
  'וַיְהִי': 'vaj.ˈhi',
  'דֶּרֶךְ': 'ˈde.ʁex',
  'דֶרֶךְ': 'ˈde.ʁex', // Psalm 2:12, after a vowel: no dagesh, said the same
  'יִשְׁרְצוּ': 'jiʃ.ʁe.ˈt͡su',
  'לָיְלָה': 'ˈlaj.la',
  'שֹׁפְטֵי': 'ʃo.fe.ˈte',
  'הַמַּיִם': 'ha.ˈma.jim',
  'וַיֹּאמֶר': 'va.ˈjo.mer',
  'וַיִּקְרָא': 'va.jik.ˈʁa',
  'רְשָׁעִים': 'ʁe.ʃa.ˈʔim',
  'צַדִּיקִים': 't͡sa.di.ˈkim',
  'לְמִינֵהוּ': 'le.mi.ˈne.hu',
  'וַיַּבְדֵּל': 'va.jav.ˈdel',
  'הַגְּדֹלִים': 'ha.ge.do.ˈlim',
  'אַשְׁרֵי': 'ʔaʃ.ˈʁe',
  'לְמֶמְשֶׁלֶת': 'le.mem.ˈʃe.let',
  'הָרֹמֶשֶׂת': 'ha.ʁo.ˈme.set',
  'וַיַּרְא': 'va.ˈjaʁ',
  // The rest of Sight Reading Syllables' words, the most common first.
  'אֲשֶׁר': 'ʔa.ˈʃeʁ',
  'הַשָּׁמַיִם': 'ha.ʃa.ˈma.jim',
  'עֶרֶב': 'ˈʔe.ʁev',
  'בֹקֶר': 'ˈvo.keʁ',
  'וְאֵת': 've.ˈʔet',
  'פְּנֵי': 'pe.ˈne',
  'עֵשֶׂב': 'ˈʔe.sev',
  'אֹתָם': 'ʔo.ˈtam',
  'נֶפֶשׁ': 'ˈne.feʃ',
  'חַיָּה': 'xa.ˈja',
  'וּבֵין': 'u.ˈven',
  'לְמִינָהּ': 'le.mi.ˈnah',
  'יְהִי': 'je.ˈhi',
  'אֶרֶץ': 'ˈʔe.ʁet͡s',
  'זֶרַע': 'ˈze.ʁa',
  'פְּרִי': 'pe.ˈʁi',
  'וְאֶת': 've.ˈʔet',
  'וַיַּעַשׂ': 'va.ˈja.ʔas',
  'הַיּוֹם': 'ha.ˈjom',
  'קָרָא': 'ka.ˈʁa',
  'אֶחָד': 'ʔe.ˈxad',
  'דֶּשֶׁא': 'ˈde.ʃe',
  'עֹשֶׂה': 'ʔo.ˈse',
  'פְּרוּ': 'pe.ˈʁu',
  'חַיַּת': 'xa.ˈjat',
  'הַיָּם': 'ha.ˈjam',
  'לָכֶם': 'la.ˈxem',
  'אָרֶץ': 'ˈʔa.ʁet͡s',
  'הַמָּיִם': 'ha.ˈma.jim',
  'הַחֹשֶׁךְ': 'ha.ˈxo.ʃex',
  'מִתַּחַת': 'mi.ˈta.xat',
  'זַרְעוֹ': 'zaʁ.ˈʔo',
  'וְהָיוּ': 've.ha.ˈju',
  'וּרְבוּ': 'u.ʁe.ˈvu',
  'גוֹיִם': 'go.ˈjim',
  'לְהָאִיר': 'le.ha.ˈʔiʁ',
  'הַמָּאוֹר': 'ha.ma.ˈʔoʁ',
  'הַשָּׁמָיִם': 'ha.ʃa.ˈma.jim',
  'וַיִּבְרָא': 'va.jiv.ˈʁa',
  'וַיְבָרֶךְ': 'vaj.ˈva.ʁex',
  'וּמִלְאוּ': 'u.mil.ˈʔu',
  'וּבְעוֹף': 'u.ve.ˈʔof',
  'תֹהוּ': 'ˈto.hu',
  'מַיִם': 'ˈma.jim',
  'מֵעַל': 'me.ˈʔal',
  'שֵׁנִי': 'ʃe.ˈni',
  'וְעֵץ': 've.ˈʔet͡s',
  'שְׁנֵי': 'ʃe.ˈne',
  'שֶׁרֶץ': 'ˈʃe.ʁet͡s',
  'כָּנָף': 'ka.ˈnaf',
  'יִרֶב': 'ˈji.ʁev',
  'רֶמֶשׂ': 'ˈʁe.mes',
  'אֹתוֹ': 'ʔo.ˈto',
  'זָכָר': 'za.ˈxaʁ',
  'לָהֶם': 'la.ˈhem',
  'הִנֵּה': 'hi.ˈne',
  'הָעֵץ': 'ha.ˈʔet͡s',
  'פְרִי': 'fe.ˈʁi',
  'זָרַע': 'ˈza.ʁa',
  'יֶרֶק': 'ˈje.ʁek',
  'עָשָׂה': 'ʔa.ˈsa',
  'מְאֹד': 'me.ˈʔod',
  'הָלַךְ': 'ha.ˈlax',
  'עָמָד': 'ʔa.ˈmad',
  'יָשָׁב': 'ja.ˈʃav',
  'כְּעֵץ': 'ke.ˈʔet͡s',
  'מָיִם': 'ˈma.jim',
  'יִתֵּן': 'ji.ˈten',
  'וְכֹל': 've.ˈxol',
  'כַּמֹּץ': 'ka.ˈmot͡s',
  'לָמָּה': 'ˈla.ma',
  'יָחַד': 'ˈja.xad',
  'וְעַל': 've.ˈʔal',
  'לָמוֹ': 'ˈla.mo',
  'אָמַר': 'ʔa.ˈmaʁ',
  'אֵלַי': 'ʔe.ˈlaj',
  'עָלַי': 'ʔa.ˈlaj',
  'אוּלַי': 'ʔu.ˈlaj',
  'אֱלֹהַי': 'ʔe.lo.ˈhaj',
  'עֵינַי': 'ʔe.ˈnaj',
  'דְּבָרַי': 'de.va.ˈʁaj',
  'סִינַי': 'si.ˈnaj',
  'בְּנִי': 'be.ˈni',
  'אַתָּה': 'ʔa.ˈta',
  'שְׁאַל': 'ʃe.ˈʔal',
  'אַפּוֹ': 'ʔa.ˈpo',
  'וָבֹהוּ': 'va.ˈvo.hu',
  'וְחֹשֶׁךְ': 've.ˈxo.ʃex',
  'תְהוֹם': 'te.ˈhom',
  'לָאוֹר': 'la.ˈʔoʁ',
  'בְּתוֹךְ': 'be.ˈtox',
  'וִיהִי': 'vi.ˈhi',
  'לָמָיִם': 'la.ˈma.jim',
  'שָׁמָיִם': 'ʃa.ˈma.jim',
  'יִקָּווּ': 'ji.ka.ˈvu',
  'מָקוֹם': 'ma.ˈkom',
  'יַמִּים': 'ja.ˈmim',
  'תַּדְשֵׁא': 'tad.ˈʃe',
  'מְאֹרֹת': 'me.ʔo.ˈʁot',
  'לְאֹתֹת': 'le.ʔo.ˈtot',
  'הַגָּדֹל': 'ha.ga.ˈdol',
  'הַקָּטֹן': 'ha.ka.ˈton',
  'וַיִּתֵּן': 'va.ji.ˈten',
  'וְעוֹף': 've.ˈʔof',
  'הַחַיָּה': 'ha.xa.ˈja',
  'לֵאמֹר': 'le.ˈmoʁ',
  'בָּאָרֶץ': 'ba.ˈʔa.ʁet͡s',
  'תּוֹצֵא': 'to.ˈt͡se',
  'בְּהֵמָה': 'be.he.ˈma',
  'וָרֶמֶשׂ': 'va.ˈʁe.mes',
  'נַעֲשֶׂה': 'na.ʔa.ˈse',
  'בִדְגַת': 'vid.ˈgat',
  'הָרֶמֶשׂ': 'ha.ˈʁe.mes',
  'הָרֹמֵשׂ': 'ha.ʁo.ˈmes',
  'הָאָדָם': 'ha.ʔa.ˈdam',
  'בְּצֶלֶם': 'be.ˈt͡se.lem',
  'וּרְדוּ': 'u.ʁe.ˈdu',
  'בִּדְגַת': 'bid.ˈgat',
  'נָתַתִּי': 'na.ˈta.ti',
  'יִהְיֶה': 'jih.ˈje',
  'וּלְכֹל': 'u.le.ˈxol',
  'רוֹמֵשׂ': 'ʁo.ˈmes',
  'וְהִנֵּה': 've.hi.ˈne',
  'הַשִּׁשִּׁי': 'ha.ʃi.ˈʃi',
  // Genesis 2:1–3 (src/data/creationWords.ts)
  'וַיְכֻלּוּ': 'vaj.xu.ˈlu',
  'וְכָל': 've.ˈxol',
  'צְבָאָם': 't͡se.va.ˈʔam',
  'וַיְכַל': 'vaj.ˈxal',
  'הַשְּׁבִיעִי': 'ha.ʃe.vi.ˈʔi',
  'מְלַאכְתּוֹ': 'me.lax.ˈto',
  'וַיִּשְׁבֹּת': 'va.jiʃ.ˈbot',
  'מִכָּל': 'mi.ˈkol',
  'וַיְקַדֵּשׁ': 'vaj.ka.ˈdeʃ',
  'שָׁבַת': 'ʃa.ˈvat',
  'לַעֲשׂוֹת': 'la.ʔa.ˈsot',
  'הָאִישׁ': 'ha.ˈʔiʃ',
  'בַּעֲצַת': 'ba.ʔa.ˈt͡sat',
  'לֵצִים': 'le.ˈt͡sim',
  'חֶפְצוֹ': 'xef.ˈt͡so',
  'יֶהְגֶּה': 'jeh.ˈge',
  'יוֹמָם': 'jo.ˈmam',
  'וְהָיָה': 've.ha.ˈja',
  'שָׁתוּל': 'ʃa.ˈtul',
  'פַּלְגֵי': 'pal.ˈge',
  'פִּרְיוֹ': 'piʁ.ˈjo',
  'בְּעִתּוֹ': 'be.ʔi.ˈto',
  'יִבּוֹל': 'ji.ˈbol',
  'יַעֲשֶׂה': 'ja.ʔa.ˈse',
  'יָקֻמוּ': 'ja.ˈku.mu',
  'בַּעֲדַת': 'ba.ʔa.ˈdat',
  'וְדֶרֶךְ': 've.ˈde.ʁex',
  'תֹּאבֵד': 'to.ˈved',
  'יֶהְגּוּ': 'jeh.ˈgu',
  'מַלְכֵי': 'mal.ˈxe',
  'מִמֶּנּוּ': 'mi.ˈme.nu',
  'יוֹשֵׁב': 'jo.ˈʃev',
  'יִשְׂחָק': 'jis.ˈxak',
  'אֲדֹנָי': 'ʔa.do.ˈnaj',
  'יִלְעַג': 'jil.ˈʔag',
  'יְדַבֵּר': 'je.da.ˈbeʁ',
  'בְאַפּוֹ': 've.ʔa.ˈpo',
  'וַאֲנִי': 'va.ʔa.ˈni',
  'מַלְכִּי': 'mal.ˈki',
  'צִיּוֹן': 't͡si.ˈjon',
  'מִמֶּנִּי': 'mi.ˈme.ni',
  'אַפְסֵי': 'ʔaf.ˈse',
  'תְּרֹעֵם': 'te.ʁo.ˈʔem',
  'בְּשֵׁבֶט': 'be.ˈʃe.vet',
  'בַּרְזֶל': 'baʁ.ˈzel',
  'כִּכְלִי': 'kix.ˈli',
  'יוֹצֵר': 'jo.ˈt͡seʁ',
  'וְעַתָּה': 've.ʔa.ˈta',
  'עִבְדוּ': 'ʔiv.ˈdu',
  'נַשְּׁקוּ': 'na.ʃe.ˈku',
  'יֶאֱנַף': 'je.ʔe.ˈnaf',
  'יִבְעַר': 'jiv.ˈʔaʁ',
  'כִּמְעַט': 'kim.ˈʔat',
  'חוֹסֵי': 'xo.ˈse',
  'וְהָאָרֶץ': 've.ha.ˈʔa.ʁet͡s',
  'מְרַחֶפֶת': 'me.ʁa.ˈxe.fet',
  'וְלַחֹשֶׁךְ': 've.la.ˈxo.ʃex',
  'וְתֵרָאֶה': 've.te.ʁa.ˈʔe',
  'הַיַּבָּשָׁה': 'ha.ja.ba.ˈʃa',
  'לַיַּבָּשָׁה': 'la.ja.ba.ˈʃa',
  'לְמִינוֹ': 'le.mi.ˈno',
  'וַתּוֹצֵא': 'va.to.ˈt͡se',
  'שְׁלִישִׁי': 'ʃe.li.ˈʃi',
  'וְשָׁנִים': 've.ʃa.ˈnim',
  'הַלַּיְלָה': 'ha.ˈlaj.la',
  'וְלִמְשֹׁל': 've.lim.ˈʃol',
  'רְבִיעִי': 'ʁe.vi.ˈʔi',
  'יְעוֹפֵף': 'je.ʔo.ˈfef',
  'בַּיַּמִּים': 'ba.ja.ˈmim',
  'וְהָעוֹף': 've.ha.ˈʔof',
  'חֲמִישִׁי': 'xa.mi.ˈʃi',
  'וְחַיְתוֹ': 've.xaj.ˈto',
  'הַבְּהֵמָה': 'ha.be.he.ˈma',
  'הָאֲדָמָה': 'ha.ʔa.da.ˈma',
  'וְיִרְדּוּ': 've.jiʁ.ˈdu',
  'בְּצַלְמוֹ': 'be.t͡sal.ˈmo',
  'וּנְקֵבָה': 'u.ne.ke.ˈva',
  'וְכִבְשֻׁהָ': 've.xiv.ˈʃu.ha',
  'וּבְדֶרֶךְ': 'u.ve.ˈde.ʁex',
  'חַטָּאִים': 'xa.ta.ˈʔim',
  'בְּתוֹרַת': 'be.to.ˈʁat',
  'וְעָלֵהוּ': 've.ʔa.ˈle.hu',
  'תִּדְּפֶנּוּ': 'ti.de.ˈfe.nu',
  'בַּמִּשְׁפָּט': 'ba.miʃ.ˈpat',
  'מְשִׁיחוֹ': 'me.ʃi.ˈxo',
  'נְנַתְּקָה': 'ne.na.te.ˈka',
  'בַּשָּׁמַיִם': 'ba.ʃa.ˈma.jim',
  'אֵלֵימוֹ': 'ʔe.ˈle.mo',
  'נָסַכְתִּי': 'na.ˈsax.ti',
  'אֲסַפְּרָה': 'ʔa.sa.pe.ˈʁa',
  'וְאֶתְּנָה': 've.ʔe.te.ˈna',
  'נַחֲלָתֶךָ': 'na.xa.la.ˈte.xa',
  'תְּנַפְּצֵם': 'te.na.pe.ˈt͡sem',
  'מְלָכִים': 'me.la.ˈxim',
  'בְּיִרְאָה': 'be.jiʁ.ˈʔa',
  'וְגִילוּ': 've.ˈgi.lu',
  'בִּרְעָדָה': 'biʁ.ʔa.ˈda',
  'וּלְמִקְוֵה': 'u.le.mik.ˈve',
  'לְהַבְדִּיל': 'le.hav.ˈdil',
  'וּלְיָמִים': 'u.le.ja.ˈmim',
  'לִמְאוֹרֹת': 'lim.ʔo.ˈʁot',
  'וּבַלַּיְלָה': 'u.va.ˈlaj.la',
  'הַתַּנִּינִם': 'ha.ta.ni.ˈnim',
  'לְמִינֵהֶם': 'le.mi.ne.ˈhem',
  'בְּצַלְמֵנוּ': 'be.t͡sal.ˈme.nu',
  'וּבַבְּהֵמָה': 'u.va.be.he.ˈma',
  'וּבְמוֹשַׁב': 'u.ve.mo.ˈʃav',
  'וְחַטָּאִים': 've.xa.ta.ˈʔim',
  'וּלְאֻמִּים': 'u.le.ʔu.ˈmim',
  'יִתְיַצְּבוּ': 'jit.ja.t͡se.ˈvu',
  'עֲבֹתֵימוֹ': 'ʔa.vo.ˈte.mo',
  'יְבַהֲלֵמוֹ': 'je.va.ha.ˈle.mo',
  'יְלִדְתִּיךָ': 'je.lid.ˈti.xa',
  'הַשְׂכִּילוּ': 'has.ˈki.lu',
  'הַכּוֹכָבִים': 'ha.ko.xa.ˈvim',
  'וּלֲהַבְדִּיל': 'u.la.hav.ˈdil',
  'כִּדְמוּתֵנוּ': 'kid.mu.ˈte.nu',
  'וּבְתוֹרָתוֹ': 'u.ve.to.ʁa.ˈto',
  'וְנַשְׁלִיכָה': 've.naʃ.ˈli.xa',
  'וּבַחֲרוֹנוֹ': 'u.va.xa.ʁo.ˈno',
  'וּלְמוֹעֲדִים': 'u.le.mo.ʔa.ˈdim',
  'וּבְכָל': 'u.ve.ˈxol',
  'וּלְכָל': 'u.le.ˈxol',
  // Full Sight Reading's other words: one syllable, a Sheva after a long vowel (said, as the app writes it), and the exceptions.
  'עַל': 'ˈʔal',
  'אֶת': 'ˈʔet',
  'כִּי': 'ˈki',
  'כֵן': 'ˈxen',
  'טוֹב': 'ˈtov',
  'לֹא': 'ˈlo',
  'בֵּין': 'ˈben',
  'בוֹ': 'ˈvo',
  'אֶל': 'ˈʔel',
  'עֵץ': 'ˈʔet͡s',
  'בּוֹ': 'ˈbo',
  'אִם': 'ˈʔim',
  'אוֹר': 'ˈʔoʁ',
  'עוֹף': 'ˈʔof',
  'אֵת': 'ˈʔet',
  'כֵּן': 'ˈken',
  'אָז': 'ˈʔaz',
  'הַר': 'ˈhaʁ',
  'חֹק': 'ˈxok',
  'בַר': 'ˈvaʁ',
  'פֶּן': 'ˈpen',
  'רִיק': 'ˈʁik',
  'הָיְתָה': 'ha.je.ˈta',
  'שָׁרְצוּ': 'ʃa.ʁe.ˈt͡su',
  'רָגְשׁוּ': 'ʁa.ge.ˈʃu',
  'הַלָּיְלָה': 'ha.ˈlaj.la',
  'וָלָיְלָה': 'va.ˈlaj.la',
  'נוֹסְדוּ': 'no.se.ˈdu',
  'הִוָּסְרוּ': 'hi.va.se.ˈʁu',
  'הָרְשָׁעִים': 'ha.ʁe.ʃa.ˈʔim',
  'וַאֲחֻזָּתְךָ': 'va.ʔa.xu.za.te.ˈxa',
  'וְתֹאבְדוּ': 've.to.ve.ˈdu',
  'וְרוֹזְנִים': 've.ʁo.ze.ˈnim',
  'מוֹסְרוֹתֵימוֹ': 'mo.se.ʁo.ˈte.mo',
  'וְרוּחַ': 've.ˈʁu.ax',
  'רָקִיעַ': 'ʁa.ˈki.a',
  'רְקִיעַ': 'ʁe.ˈki.a',
  'הָרָקִיעַ': 'ha.ʁa.ˈki.a',
  'לָרָקִיעַ': 'la.ʁa.ˈki.a',
  'בִּרְקִיעַ': 'biʁ.ˈki.a',
  'מַזְרִיעַ': 'maz.ˈʁi.a',
  'זֹרֵעַ': 'zo.ˈʁe.a',
  'יוֹדֵעַ': 'jo.ˈde.a',
  'יַצְלִיחַ': 'jat͡s.ˈli.ax',
  'כָּל': 'ˈkol',
  'כָל': 'ˈxol',
  'יְהוָה': 'ʔa.do.ˈnaj',
  'לְאָכְלָה': 'le.ʔox.ˈla',
  'קָדְשִׁי': 'kod.ˈʃi',
};

/**
 * What the voice is given for the few words it gets wrong from their own sounds, chosen by
 * ear from several tries. Not how they're said: that's in SOUNDS, which their syllables are timed by.
 */
const GIVEN = {
  // It ran the last two syllables together, so three sounded like two. A space, or an extra ʔ, makes it stop between them.
  'וַיַּעַשׂ': 'va.ˈja ʔas',
  'נַעֲשֶׂה': 'na.ʔ.ʔa.ˈseː',
  // It stressed the o. A longer a takes the stress back.
  'בְּתוֹרַת': 'be.to.ˈʁa.at',
  // It swallowed the first a. A second one makes it long enough to hear.
  'שָׁרְצוּ': 'ʃa.a.ʁe.ˈt͡su',
};

/**
 * Words with an ה that closes a syllable. The voice hums it, which sounds like one more vowel (yeh-hi-ge),
 * whatever it's given, so its recording is edited: from `from` to `to`, in seconds into what Azure
 * sends, the ה becomes WHISPER of breath. Chosen by ear from several tries. Time them again if VOICE or SPEED changes.
 */
const WHISPERED = {
  'יֶהְגֶּה': { from: 0.455, to: 0.575 },
  'יֶהְגּוּ': { from: 0.465, to: 0.595 },
  'יִהְיֶה': { from: 0.405, to: 0.5 },
};
/** How long a whispered ה is, in seconds. */
const WHISPER = 0.06;

/** The pause at a verse's main pause (the atnah, between its halves), in a verse with no direction of its own. */
const VERSE_PAUSE = '250ms';

/** How quiet a pause between phrases is, against the loudest moment (-36 dB), and how long it is at least, in seconds. */
const PAUSE_LEVEL = 10 ** (-36 / 20);
const PAUSE_MIN = 0.2;

/** The words to record, by group. Each is { text: pointed Hebrew, name: a transliteration for the file name (optional) }. */
const WORDS = {
  /** Every letter's name, as the letter pages, quick checks and charts say it. */
  async letters() {
    const { courseLetters } = await load('/src/data/alphabet.ts');
    return courseLetters.flatMap((l) => [
      { text: l.hebrewName, name: l.nameTranslit },
      ...(l.taught?.hebrewName ? [{ text: l.taught.hebrewName, name: l.taught.nameTranslit ?? l.nameTranslit }] : []),
    ]);
  },
  /** Every vowel mark's name, as the vowel lessons say it, and each vowel's example word (the Reference tables). */
  async vowels() {
    const { vowels } = await load('/src/data/alphabet.ts');
    return vowels.flatMap((v) => [
      ...(v.hebrewName ? [{ text: v.hebrewName, name: v.nameTranslit }] : []),
      ...(v.example ? [{ text: v.example.word, name: v.example.translit }] : []),
    ]);
  },
  /** The example words in lesson copy that have a play button: `demo:syllables?word=הָאָרֶץ`. */
  async examples() {
    const dir = join(ROOT, 'src/content');
    return readdirSync(dir, { recursive: true })
      .filter((file) => file.endsWith('.md'))
      .flatMap((file) => [...readFileSync(join(dir, file), 'utf8').matchAll(/!\[([^\]]*)\]\(demo:syllables\?word=([^)&\s]+)/g)])
      // The alt text starts with the word and its transliteration: ![הָאָרֶץ ha'arets split into…]
      .map(([, alt, word]) => ({ text: decodeURIComponent(word), name: alt.match(/^\S+\s+([a-zẖ'-]+)/i)?.[1] }));
  },
  /** Sight Reading Syllables' words, which play after every answer. */
  async syllableReading() {
    const words = JSON.parse(readFileSync(join(ROOT, 'src/data/syllableReadingWords.json'), 'utf8'));
    return Object.entries(words).map(([text, split]) => ({ text, name: split.replaceAll('-', '') }));
  },
  /** Full Sight Reading's words, which play after every answer too: every word of Genesis 1 and Psalms 1 and 2, as the practice shows it. */
  async fullReading() {
    const [{ course }, { courseLetters, vowels }, { buildCourse, lessonsIn }] = await Promise.all([load('/src/data/course.ts'), load('/src/data/alphabet.ts'), load('/src/engine/lessons.ts')]);
    const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'full-sight-reading');
    return lesson.words.map((w) => ({ text: w.word, name: w.translit }));
  },
  /** The reading practices' words (The Creation, Psalms 1 and 2), each said as it's typed. Those with no line in SOUNDS (Genesis 2:1–3's) are left to the device's voice for now. */
  async phraseReading() {
    const [{ course }, { courseLetters, vowels }, { buildCourse, lessonsIn }] = await Promise.all([load('/src/data/course.ts'), load('/src/data/alphabet.ts'), load('/src/engine/lessons.ts')]);
    const lessons = lessonsIn(buildCourse(course, courseLetters, vowels)).filter((l) => l.rounds?.phrases);
    return lessons.flatMap((lesson) => lesson.words.map((w) => ({ text: w.word, name: w.translit, optional: true })));
  },
  /** Its verses, whole, which play on a verse's page once its last line is read. Each verse's sounds come from its words' (verseSounds): one with a word that has none isn't recorded yet. */
  async verses() {
    const [{ PHRASE_VERSES }, { PSALMS_VERSES }, { verseText }] = await Promise.all([load('/src/data/phrases.ts'), load('/src/data/psalmPhrases.ts'), load('/src/engine/phraseReading.ts')]);
    return [...PHRASE_VERSES, ...PSALMS_VERSES].map((v) => ({ text: verseText(v), verse: v, name: v.ref }));
  },
};

/** A word whose stress falls on an א or ע straight after another consonant (זַרְעוֹ, zar'o). Without its stress the voice skips the stop between them (zaro). */
const STOPPED = /[^aeiouː.]\.ˈʔ/;

/**
 * A verse's sounds: each word's from SOUNDS, a space apart, with a | between its halves. Empty if a word has none yet.
 * `given` is what the voice is given, when that's different: a word in GIVEN is given that (its spaces as +, so it
 * stays one word), and a word before a maqaf loses its stress, unless it's STOPPED.
 */
function verseSounds(verse, soundsOf, givenFor) {
  // A word joined to the next by a maqaf (עַל־פְּנֵי) is said with it, without a stress of its own.
  const halves = verse.halves.map((half) => half.flatMap((p) => nfc(p.he).trim().split(/\s+/).flatMap((token) => token.split('\u05BE').map((w, i, all) => ({ w, joined: i < all.length - 1 })))));
  const words = halves.flat().map(({ w, joined }) => ({ w: w.replaceAll('\u05C7', '\u05B8'), joined }));
  if (words.some(({ w }) => !soundsOf.has(w))) return {};
  const join = (each) => halves.map((half) => half.map(each).join(' ')).join(' | ');
  let i = 0;
  const sounds = join(() => soundsOf.get(words[i++].w));
  i = 0;
  const said = join(() => {
    const { w, joined } = words[i++];
    const given = givenFor.get(w)?.replaceAll(' ', '+') ?? soundsOf.get(w);
    return joined && !STOPPED.test(given) ? given.replaceAll('ˈ', '') : given;
  });
  return { sounds, given: said === sounds ? undefined : said };
}

/** How a verse is directed, a phrase at a time (scripts/verse-direction.mjs), or undefined. Its phrases have to be the verse. */
function directionOf(ref, text) {
  const phrases = VERSE_DIRECTION[ref];
  if (!phrases) return undefined;
  const wordsIn = (s) => nfc(s).split(/[ \u05BE]/).join(' ');
  if (wordsIn(phrases.map((p) => p.say).join(' ')) !== wordsIn(text)) throw new Error(`The phrases of ${ref} in scripts/verse-direction.mjs aren't the words of the verse`);
  // How it's put in words is for people, so rewording it doesn't record the verse again.
  return phrases.map(({ say, speed, pitch, volume, pause, asks }) => ({ say: nfc(say), speed, pitch, volume, pause, ...(asks && { asks }) }));
}

async function load(path) {
  const { module } = await runnerImport(path, { root: ROOT, configFile: false, logLevel: 'error' });
  return module;
}

const nfc = (s) => s.normalize('NFC');

/** Each bare letter's transliteration, for file names of words with no name given. */
let letterTranslit = null;

async function consonants(text) {
  if (!letterTranslit) {
    const { letters } = await load('/src/data/alphabet.ts');
    letterTranslit = new Map(letters.map((l) => [stripPoints(l.letter), (l.taught?.translit ?? l.translit).replace("'", '')]));
  }
  return [...stripPoints(text)].map((c) => letterTranslit.get(c) ?? (c === ' ' ? '-' : '')).join('');
}

const stripPoints = (s) => s.normalize('NFD').replace(/[\u0591-\u05C7]/g, '');

/** A file name that reads as the word and is unique to its exact spelling: dalet-3f9a2c.m4a. */
async function fileName(text, name) {
  const slug = (name ?? (await consonants(text)))
    .normalize('NFD')
    .replace(/[^\x00-\x7f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const hash = createHash('sha1').update(nfc(text)).digest('hex').slice(0, 6);
  return `${slug || 'word'}-${hash}.m4a`;
}

function readJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}

function writeJson(path, value) {
  const sorted = Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`);
}

function run(cmd, args, input) {
  const r = spawnSync(cmd, args, { input, encoding: 'utf8' });
  if (r.error) throw new Error(r.error.code === 'ENOENT' ? `${cmd} isn't installed.` : `${cmd}: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed:\n${r.stderr}`);
  return r.stdout;
}

/** The request for one word, or a verse: each Hebrew word in it with its own sounds, and a pause for each | in a verse's, or its phrases as they're directed. */
function ssml({ text, sounds, given, verse, direction }) {
  const words = text.split(/[ \u05BE]/);
  const said = verse ? (given ?? sounds).split(' ').filter((s) => s !== '|') : given ? [given] : sounds.split(' ');
  if (words.length !== said.length) throw new Error(`SOUNDS for ${text} needs one group of sounds for each of its ${words.length} words`);
  const phoneme = (w, i) => `<phoneme alphabet="ipa" ph="${said[i].replaceAll('+', ' ')}">${w}</phoneme>`;
  const speak = (body) => `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="he-IL"><voice name="${VOICE}">${body}</voice></speak>`;
  if (direction) {
    let at = 0;
    const signed = (n) => (n < 0 ? `${n}` : `+${n}`);
    const phrases = direction.map(({ say, speed, pitch, volume, asks }, p) => {
      const from = at;
      at += say.split(/[ \u05BE]/).length;
      const contour = pitch.map((st, i) => `(${Math.round((100 * i) / (pitch.length - 1))}%,${signed(st)}st)`).join(' ');
      const body = words.slice(from, at).map((w, i) => phoneme(w, from + i)).join(' ');
      // The comma makes the voice stop, for longer than asked: setPauses makes each pause as long as it should be.
      return `<prosody rate="${signed(speed)}%" volume="${signed(volume)}%" contour="${contour}">${body}${p < direction.length - 1 ? ',' : asks ? '?' : '.'}</prosody>`;
    });
    return speak(phrases.join(' '));
  }
  const pauses = verse ? (given ?? sounds).split(' ').flatMap((s, i, all) => (s === '|' ? [all.slice(0, i).filter((x) => x !== '|').length - 1] : [])) : [];
  const body = words
    .map((w, i) => `${phoneme(w, i)}${pauses.includes(i) ? `<break time="${VERSE_PAUSE}"/>` : ''}`)
    .join(' ');
  return speak(`<prosody rate="${SPEED}">${body}</prosody>`);
}

/** The voice saying one word, as raw samples. Waits and tries again when Azure says it's too many at once. */
async function synthesize(word) {
  const region = process.env.SPEECH_REGION ?? 'eastus';
  const key = process.env.SPEECH_KEY;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'raw-24khz-16bit-mono-pcm',
        'User-Agent': 'record-audio',
        ...(key ? { 'Ocp-Apim-Subscription-Key': key } : {}),
      },
      body: ssml(word),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status === 401) throw new Error('Azure refused the key (401). Set SPEECH_KEY, and SPEECH_REGION if the resource isn\'t in eastus.');
    if (res.status !== 429 || attempt === 5) throw new Error(`Azure answered ${res.status} for ${word.text}: ${await res.text()}`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
  }
}

/** The samples without the silence around the word, but for LEAD and TAIL. */
function trim(pcm, text) {
  const samples = Math.floor(pcm.length / 2);
  const loud = (i) => Math.abs(pcm.readInt16LE(i * 2)) > SILENCE;
  let start = 0;
  while (start < samples && !loud(start)) start++;
  if (start === samples) throw new Error(`Azure sent only silence for ${text}`);
  let end = samples;
  while (!loud(end - 1)) end--;
  start = Math.max(0, start - LEAD * SAMPLE_RATE);
  end = Math.min(samples, end + TAIL * SAMPLE_RATE);
  return pcm.subarray(start * 2, end * 2);
}

/**
 * A directed verse with the pause after each phrase as long as its direction
 * says: silence is cut from the middle of a longer one, or added to a shorter.
 */
function setPauses(pcm, direction, text) {
  const step = SAMPLE_RATE / 100;
  const levels = Array.from({ length: Math.floor(pcm.length / 2 / step) }, (_, f) => {
    let sum = 0;
    for (let i = f * step; i < (f + 1) * step; i++) sum += pcm.readInt16LE(i * 2) ** 2;
    return Math.sqrt(sum / step);
  });
  const quiet = levels.reduce((a, b) => Math.max(a, b)) * PAUSE_LEVEL;
  const loud = levels.flatMap((level, f) => (level > quiet ? [f] : []));
  const gaps = loud.flatMap((f, i) => (i > 0 && (f - loud[i - 1] - 1) * step >= PAUSE_MIN * SAMPLE_RATE ? [{ from: (loud[i - 1] + 1) * step, to: f * step }] : []));
  const wanted = direction.slice(0, -1).map((p) => Math.round((p.pause / 1000) * SAMPLE_RATE));
  if (gaps.length !== wanted.length) throw new Error(`${text} has ${gaps.length} pauses, not the ${wanted.length} it's directed to have: join or split a phrase in scripts/verse-direction.mjs`);
  const pieces = [];
  let at = 0;
  gaps.forEach(({ from, to }, i) => {
    const kept = Math.floor(Math.min(wanted[i], to - from) / 2);
    pieces.push(pcm.subarray(at * 2, (from + kept) * 2), Buffer.alloc(Math.max(0, wanted[i] - 2 * kept) * 2));
    at = to - kept;
  });
  return Buffer.concat([...pieces, pcm.subarray(at * 2)]);
}

/** The same sound as breath: how loud it is at each pitch, in short windows, with none of the voice's hum. */
function whisper(x) {
  const N = 192;
  const HOP = N / 4;
  const window = Float64Array.from({ length: N }, (_, n) => 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (N - 1)));
  const y = new Float64Array(x.length);
  const weight = new Float64Array(x.length);
  // The same noise every time, so recording a word again gives the same file.
  let seed = 3;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let at = 0; at + N <= x.length; at += HOP) {
    for (let k = 0; k <= N / 2; k++) {
      const step = (2 * Math.PI * k) / N;
      let re = 0;
      let im = 0;
      for (let n = 0; n < N; n++) {
        re += x[at + n] * window[n] * Math.cos(step * n);
        im -= x[at + n] * window[n] * Math.sin(step * n);
      }
      const size = (Math.hypot(re, im) * (k === 0 || k === N / 2 ? 1 : 2)) / N;
      const phase = 2 * Math.PI * random();
      for (let n = 0; n < N; n++) y[at + n] += size * Math.cos(step * n + phase) * window[n];
    }
    for (let n = 0; n < N; n++) weight[at + n] += window[n] ** 2;
  }
  return y.map((v, i) => v / Math.max(weight[i], 1e-3));
}

/** The samples with the hummed ה between `from` and `to` whispered, and shorter. */
function whisperHe(pcm, { from, to }) {
  const x = Float64Array.from({ length: Math.floor(pcm.length / 2) }, (_, i) => pcm.readInt16LE(i * 2));
  const at = (seconds) => Math.floor(seconds * SAMPLE_RATE);
  // Each piece fades into the next.
  const fade = at(0.018);
  const margin = 400;
  const length = at(WHISPER) + 2 * fade;
  const breath = whisper(x.subarray(at(from) - margin, at(from) + length + margin)).subarray(margin, margin + length);
  // Breath has little in the lows: take most of them out, make up for it, and let it die away.
  const lows = (i) => breath.subarray(Math.max(0, i - 12), i + 12).reduce((sum, v) => sum + v, 0) / 24;
  const he = breath.map((v, i) => (v - 0.75 * lows(i)) * 1.58 * (1 - (0.55 * i) / (length - 1)));

  const rest = x.subarray(at(to) - fade);
  const y = new Float64Array(at(from) + length - fade + rest.length);
  const up = (i) => Math.sin((Math.PI / 2) * Math.min(1, i / (fade - 1)));
  const add = (piece, start, fadeIn, fadeOut) =>
    piece.forEach((v, i) => (y[start + i] += v * (fadeIn ? up(i) : 1) * (fadeOut ? up(piece.length - 1 - i) : 1)));
  add(x.subarray(0, at(from) + fade), 0, false, true);
  add(he, at(from), true, true);
  add(rest, at(from) + length - fade, true, false);

  const out = Buffer.alloc(y.length * 2);
  y.forEach((v, i) => out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v))), i * 2));
  return out;
}

/** How far a directed verse's pitches are moved, all together, until the voice follows them: in semitones, too little to hear. */
const NUDGES = [0, -0.1, 0.1, -0.2, 0.2, -0.4, 0.4];

/** Whether two recordings are the same, but for the faint noise that changes from one request to the next. */
function isSame(a, b) {
  if (Math.abs(a.length - b.length) > 0.1 * SAMPLE_RATE * 2) return false;
  for (let i = 0; i < Math.min(a.length, b.length) - 1; i += 2) if (Math.abs(a.readInt16LE(i) - b.readInt16LE(i)) > 4000) return false;
  return true;
}

/**
 * A directed verse, read with its pitches. For some verses the voice ignores
 * every pitch it's given, and reads them as if there were none, until they're
 * all a little higher or lower: so it's compared with a reading that has none.
 */
async function synthesizeDirected(word) {
  const moved = (move) => ({ ...word, direction: word.direction.map((p) => ({ ...p, pitch: p.pitch.map(move) })) });
  const flat = await synthesize(moved(() => 0));
  for (const nudge of NUDGES) {
    const sent = await synthesize(moved((st) => Number((st + nudge).toFixed(2))));
    if (!isSame(sent, flat)) return sent;
  }
  throw new Error(`The voice ignores the pitches of ${word.verse}: change them a little in scripts/verse-direction.mjs`);
}

/** Record one word to public/audio/words/<file>. */
async function record(word) {
  const sent = await (word.direction ? synthesizeDirected(word) : synthesize(word));
  const edited = word.whispered ? whisperHe(sent, word.whispered) : word.direction ? setPauses(sent, word.direction, word.text) : sent;
  const pcm = trim(edited, word.text);
  const input = ['-f', 's16le', '-ar', String(SAMPLE_RATE), '-ac', '1', '-i', 'pipe:0'];
  run('ffmpeg', ['-v', 'error', '-y', ...input, '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', join(OUT, word.file)], pcm);
}

function play(path) {
  if (process.platform === 'darwin') run('afplay', [path]);
  else run('ffplay', ['-v', 'error', '-nodisp', '-autoexit', path]);
}

function parseArgs(argv) {
  const opts = { all: false, play: false, list: false, only: [] };
  for (const a of argv) {
    if (a === '--all') opts.all = true;
    else if (a === '--play') opts.play = true;
    else if (a === '--list') opts.list = true;
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`);
    else opts.only.push(a);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const byWord = (map) => new Map(Object.entries(map).map(([text, sounds]) => [nfc(text), sounds]));
  const soundsOf = byWord(SOUNDS);
  const givenFor = byWord(GIVEN);
  const whisperedIn = byWord(WHISPERED);

  // Every word, once each, with its file.
  const words = new Map();
  for (const group of Object.values(WORDS)) {
    for (const { text, name, verse, optional } of await group()) {
      const key = nfc(text);
      if (words.has(key)) continue;
      const file = await fileName(key, name);
      if (verse) {
        const said = verseSounds(verse, soundsOf, givenFor);
        if (said.sounds) words.set(key, { text: key, ...said, verse: verse.ref, direction: directionOf(verse.ref, key), file });
      } else if (soundsOf.has(key) || !optional) {
        words.set(key, { text: key, sounds: soundsOf.get(key), given: givenFor.get(key), whispered: whisperedIn.get(key), file });
      }
    }
  }
  // A word on the command line is pointed Hebrew, a file name, or the name before its hash (dalet: both Dalets).
  const matches = (w, o) => w.text === nfc(o) || w.file === o || w.file.replace(/-[0-9a-f]{6}\.m4a$/, '') === o.replace(/\.m4a$/, '');
  for (const o of opts.only) {
    if (![...words.values()].some((w) => matches(w, o))) throw new Error(`"${o}" isn't one of the words to record (see --list)`);
  }
  const picked = (w) => opts.only.some((o) => matches(w, o));

  const sources = readJson(SOURCES);
  const isCurrent = (w) => {
    const s = sources[w.file];
    return s && s.text === w.text && s.sounds === w.sounds && s.given === w.given && isDeepStrictEqual(s.whispered, w.whispered) && isDeepStrictEqual(s.direction, w.direction) && s.voice === VOICE && s.speed === SPEED && existsSync(join(OUT, w.file));
  };

  if (opts.list) {
    for (const w of words.values()) {
      const state = !w.sounds ? 'no sounds' : isCurrent(w) ? 'recorded' : sources[w.file] ? 'changed' : 'new';
      console.log(`${state.padEnd(9)} ${w.file.padEnd(24)} ${w.text}  ${w.sounds ?? ''}`);
    }
    return;
  }

  if (opts.play) {
    for (const w of words.values()) {
      if (opts.only.length && !picked(w)) continue;
      if (!existsSync(join(OUT, w.file))) continue;
      console.log(`${w.file.padEnd(24)} ${w.text}`);
      play(join(OUT, w.file));
    }
    return;
  }

  const unsaid = [...words.values()].filter((w) => !w.sounds);
  if (unsaid.length) throw new Error(`Add how these are said to SOUNDS in scripts/record-audio.mjs first: ${unsaid.map((w) => w.text).join(', ')}`);

  mkdirSync(OUT, { recursive: true });
  const manifest = readJson(MANIFEST);
  let recorded = 0;
  try {
    for (const w of words.values()) {
      const redo = opts.only.length ? picked(w) : opts.all || !isCurrent(w);
      if (redo) {
        console.log(`recording ${w.file.padEnd(24)} ${w.text}  ${w.given ?? w.sounds}`);
        await record(w);
        sources[w.file] = { text: w.text, sounds: w.sounds, given: w.given, whispered: w.whispered, verse: w.verse, direction: w.direction, voice: VOICE, speed: SPEED };
        recorded++;
      }
      if (existsSync(join(OUT, w.file))) manifest[w.text] = `${DIR}/${w.file}`;
    }
  } finally {
    // Save what was recorded even if a later word failed, so it isn't recorded again.
    const keep = new Set([...words.values()].map((w) => w.file));
    let removed = 0;
    for (const file of readdirSync(OUT)) {
      if (file.endsWith('.m4a') && !keep.has(file)) {
        rmSync(join(OUT, file));
        removed++;
      }
    }
    for (const file of Object.keys(sources)) if (!keep.has(file)) delete sources[file];
    for (const [text, file] of Object.entries(manifest)) {
      if (file.startsWith(`${DIR}/`) && !keep.has(file.slice(DIR.length + 1))) delete manifest[text];
    }
    writeJson(SOURCES, sources);
    writeJson(MANIFEST, manifest);
    console.log(`Recorded ${recorded} of ${words.size} words with ${VOICE}${removed ? `; removed ${removed} no longer used` : ''}.`);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
