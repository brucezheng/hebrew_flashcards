// Words traced through history for the `sound-changes` demo
// (`demo:sound-changes?word=reason`). Each stage's note is in
// src/content/sound-changes.md, under `## <word>: <stage id>`.
//
// The pronunciations are reconstructions. A sound keeps its id as it changes, so
// the demo can show it turning into what it became (see src/engine/soundChanges.ts).

import { STRESS, type Sound, type WordHistory } from '../engine/soundChanges';

/** A row of sounds from `id:ipa` pairs: `s('r:r', 'a:ɛ')`. */
const s = (...pairs: string[]): Sound[] =>
  pairs.map((pair) => {
    const at = pair.indexOf(':');
    return { id: pair.slice(0, at), ipa: pair.slice(at + 1) };
  });

const stress = (moved = false): Sound => ({ id: 'stress', ipa: STRESS, ...(moved && { moved }) });

/**
 * "reason", from Latin ratiōnem through Old French raison. Its sounds, by id:
 * r; a (a, ɛ, ɛː, eː, iː); t (t, then z); i (the i of ti, which went ahead of the
 * t in Old French and later merged into the vowel before it); o (oː, u, ə); n;
 * and the Latin ending e, m.
 */
const REASON: WordHistory = {
  id: 'reason',
  stages: [
    {
      id: 'latin',
      era: 'Latin',
      date: '',
      spelling: 'ratiōnem',
      sounds: [...s('r:r', 'a:a', 't:t', 'i:i'), stress(), ...s('o:oː', 'n:n', 'e:e', 'm:m')],
      soundsLike: 'rah-tee-OH-nem',
    },
    {
      id: 'old-french',
      era: 'Old French',
      date: 'c. 1100',
      spelling: 'raison, reison',
      sounds: [...s('r:r', 'a:ɛ', 'i:i'), stress(), ...s('t:z', 'o:u', 'n:n')],
      soundsLike: 'ray-ZOON',
    },
    {
      id: 'middle-english',
      era: 'Middle English',
      date: 'c. 1250–1400',
      spelling: 'reson',
      sounds: [stress(true), ...s('r:r'), { id: 'a', ipa: 'ɛː', merges: ['i'] }, ...s('t:z', 'o:u', 'n:n')],
      soundsLike: 'REH-zoon',
    },
    {
      id: 'shakespeare',
      era: 'Shakespeare',
      date: 'c. 1600',
      spelling: 'reason',
      sounds: [stress(), ...s('r:r', 'a:eː', 't:z', 'o:ə', 'n:n')],
      soundsLike: 'RAY-zn',
    },
    {
      id: '1700s',
      era: 'After Shakespeare',
      date: '1600s–1700s',
      spelling: 'reason',
      sounds: [stress(), ...s('r:r', 'a:iː', 't:z', 'o:ə', 'n:n')],
      soundsLike: 'REE-zn',
    },
    {
      id: 'today',
      era: 'Today',
      date: '',
      spelling: 'reason',
      sounds: [stress(), ...s('r:r', 'a:iː', 't:z', 'o:ə', 'n:n')],
      soundsLike: 'REE-zn',
    },
  ],
};

/**
 * "knight", English from the start: Old English cniht, "boy, servant". Its
 * sounds, by id: k (lost by 1600); n; i (i, iː, then ə, then a); ç, the throat
 * sound written h and later gh (merged into the vowel, lengthening it); g, the
 * glide the long vowel grew in the Great Vowel Shift (i, then ɪ); t.
 */
const KNIGHT: WordHistory = {
  id: 'knight',
  stages: [
    {
      id: 'old-english',
      era: 'Old English',
      date: 'c. 900',
      spelling: 'cniht',
      sounds: s('k:k', 'n:n', 'i:i', 'ç:ç', 't:t'),
      soundsLike: 'k-nicht',
    },
    {
      id: 'middle-english',
      era: 'Middle English',
      date: 'c. 1100–1400',
      spelling: 'knyght, knight',
      sounds: s('k:k', 'n:n', 'i:i', 'ç:ç', 't:t'),
      soundsLike: 'k-nicht',
    },
    {
      id: '1400s',
      era: 'Late Middle English',
      date: 'c. 1400s',
      spelling: 'knight',
      sounds: [...s('k:k', 'n:n'), { id: 'i', ipa: 'iː', merges: ['ç'] }, ...s('t:t')],
      soundsLike: 'k-neet',
    },
    {
      id: '1500s',
      era: 'Early Modern English',
      date: 'c. 1500s',
      spelling: 'knight',
      sounds: [...s('k:k', 'n:n', 'i:ə'), { id: 'g', ipa: 'i', splitFrom: 'i' }, ...s('t:t')],
      soundsLike: 'k-nuh-eet',
    },
    {
      id: 'shakespeare',
      era: 'Shakespeare',
      date: 'c. 1600',
      spelling: 'knight',
      sounds: s('n:n', 'i:ə', 'g:i', 't:t'),
      soundsLike: 'nuh-eet',
    },
    {
      id: 'today',
      era: 'Today',
      date: '',
      spelling: 'knight',
      sounds: s('n:n', 'i:a', 'g:ɪ', 't:t'),
      soundsLike: 'nite',
    },
  ],
};

/**
 * "prove", from Latin probare through Old French prover. Its sounds, by id:
 * p; r; o (o, oː, uː, then ʊ around 1600, and uː again); b (b, then v); a, the
 * Latin long a (eː in French); r2 and e, the Latin ending; and the English verb
 * ending -en (schwa, n) that took the place of the French -er for a while.
 */
const PROVE: WordHistory = {
  id: 'prove',
  stages: [
    {
      id: 'latin',
      era: 'Latin',
      date: '',
      spelling: 'probare',
      sounds: [...s('p:p', 'r:r', 'o:o'), stress(), ...s('b:b', 'a:aː', 'r2:r', 'e:e')],
      soundsLike: 'pro-BAH-reh',
    },
    {
      id: 'old-french',
      era: 'Old French',
      date: 'c. 1100',
      spelling: 'prover',
      sounds: [...s('p:p', 'r:r', 'o:o'), stress(), ...s('b:v', 'a:eː', 'r2:r')],
      soundsLike: 'pro-VAIR',
    },
    {
      id: 'middle-english',
      era: 'Middle English',
      date: 'c. 1200–1400',
      spelling: 'proven',
      sounds: [stress(true), ...s('p:p', 'r:r', 'o:oː', 'b:v', 'schwa:ə', 'n:n')],
      soundsLike: 'PROH-ven',
    },
    {
      id: 'great-vowel-shift',
      era: 'Early Modern English',
      date: 'c. 1400–1600',
      spelling: 'prove',
      sounds: s('p:p', 'r:r', 'o:uː', 'b:v'),
      soundsLike: 'proov',
    },
    {
      id: 'shakespeare',
      era: 'Shakespeare',
      date: 'c. 1600',
      spelling: 'prove',
      sounds: s('p:p', 'r:r', 'o:ʊ', 'b:v'),
      soundsLike: 'proov, short as in put',
    },
    {
      id: 'today',
      era: 'Today',
      date: '',
      spelling: 'prove',
      sounds: s('p:p', 'r:r', 'o:uː', 'b:v'),
      soundsLike: 'proov',
    },
  ],
};

/**
 * "kokhav", star, which Arabic still says as kawkab. Its sounds, by id: k1 (the
 * first k, always hard); a1 (a, then oː once the w merged into it, then o); w;
 * k2 (k, then x after a vowel); a2; b (b, then v after a vowel); u (the old ending).
 */
const KOKHAV: WordHistory = {
  id: 'kokhav',
  stages: [
    {
      id: 'before-hebrew',
      era: 'Before Hebrew',
      date: '',
      spelling: 'not written down',
      sounds: s('k1:k', 'a1:a', 'w:w', 'k2:k', 'a2:a', 'b:b', 'u:u'),
      soundsLike: 'kow-kah-boo',
    },
    {
      id: 'early-hebrew',
      era: 'Early Hebrew',
      date: 'c. 1000 BC',
      spelling: 'כוכב',
      sounds: s('k1:k', 'a1:a', 'w:w', 'k2:k', 'a2:a', 'b:b'),
      soundsLike: 'kow-kahb',
    },
    {
      id: 'later-hebrew',
      era: 'Later Hebrew',
      date: 'c. 500 BC',
      spelling: 'כוכב',
      sounds: [...s('k1:k'), { id: 'a1', ipa: 'oː', merges: ['w'] }, ...s('k2:k', 'a2:a', 'b:b')],
      soundsLike: 'koh-kahb',
    },
    {
      id: 'second-temple',
      era: 'Second Temple',
      date: 'after 400 BC',
      spelling: 'כוכב',
      sounds: s('k1:k', 'a1:oː', 'k2:x', 'a2:a', 'b:v'),
      soundsLike: 'koh-khahv',
    },
    {
      id: 'masoretes',
      era: 'The Masoretes',
      date: 'c. 900 AD',
      spelling: 'כּוֹכָב',
      sounds: s('k1:k', 'a1:oː', 'k2:x', 'a2:a', 'b:v'),
      soundsLike: 'koh-khahv',
    },
    {
      id: 'today',
      era: 'Today',
      date: '',
      spelling: 'כוכב',
      sounds: s('k1:k', 'a1:o', 'k2:x', 'a2:a', 'b:v'),
      soundsLike: 'ko-khav',
    },
  ],
};

/**
 * "justice", from Latin iustitia through Old French justice. Its sounds, by id:
 * j (j, then dʒ: the sound that got the letter J); u (uː, u, y, ʊ, ɤ, ʌ: the V
 * that became U); s; t1; i1 (i, then ɪ); t2 (t, ts, then s); i2 (the i before
 * the ending, a glide in Late Latin that merged into the ts); and a, the Latin
 * ending (a, then ə, then gone).
 */
const JUSTICE: WordHistory = {
  id: 'justice',
  stages: [
    {
      id: 'latin',
      era: 'Latin',
      date: '',
      spelling: 'IVSTITIA',
      sounds: [...s('j:j', 'u:uː', 's:s'), stress(), ...s('t1:t', 'i1:i', 't2:t', 'i2:i', 'a:a')],
      soundsLike: 'yoos-TEE-tee-ah',
    },
    {
      id: 'late-latin',
      era: 'Late Latin',
      date: 'c. 400s',
      spelling: 'iustitia',
      sounds: [...s('j:dʒ', 'u:u', 's:s'), stress(), ...s('t1:t', 'i1:i', 't2:ts', 'i2:j', 'a:a')],
      soundsLike: 'joos-TEETS-yah',
    },
    {
      id: 'old-french',
      era: 'Old French',
      date: 'c. 1100',
      spelling: 'iustice, iustise',
      sounds: [...s('j:dʒ', 'u:y', 's:s'), stress(), ...s('t1:t', 'i1:i'), { id: 't2', ipa: 'ts', merges: ['i2'] }, ...s('a:ə')],
      soundsLike: 'jüs-TEET-suh',
    },
    {
      id: 'middle-english',
      era: 'Middle English',
      date: 'c. 1300',
      spelling: 'iustice',
      sounds: [stress(true), ...s('j:dʒ', 'u:ʊ', 's:s', 't1:t', 'i1:ɪ', 't2:s')],
      soundsLike: 'JUSS-tiss, u as in put',
    },
    {
      id: 'king-james',
      era: 'King James Bible',
      date: '1611',
      spelling: 'iustice',
      sounds: [stress(), ...s('j:dʒ', 'u:ɤ', 's:s', 't1:t', 'i1:ɪ', 't2:s')],
      soundsLike: 'JUSS-tiss, u almost as in cut',
    },
    {
      id: 'today',
      era: 'Today',
      date: '',
      spelling: 'justice',
      sounds: [stress(), ...s('j:dʒ', 'u:ʌ', 's:s', 't1:t', 'i1:ɪ', 't2:s')],
      soundsLike: 'JUS-tiss',
    },
  ],
};

/**
 * "Solomon", שלמה, whose first vowel wore down to a vocal Sheva and then to
 * nothing. Its sounds, by id: sh; a (a, then a quick ă, then a quick ĕ, then
 * gone); l; o1; m; o2. The first stage is how the Septuagint's translators heard
 * it, inferred from their Greek spelling Σαλωμων (Greek had no sh, and they added
 * an ending); the Masoretes' form follows Geoffrey Khan, and the Sephardi one
 * Almoli (1519).
 */
const SHLOMO: WordHistory = {
  id: 'shlomo',
  stages: [
    {
      id: 'septuagint',
      era: 'The Septuagint',
      date: 'c. 200 BC',
      spelling: 'Σαλωμων',
      sounds: [...s('sh:ʃ', 'a:a', 'l:l', 'o1:oː'), stress(), ...s('m:m', 'o2:oː')],
      soundsLike: 'shah-loh-MOH',
    },
    {
      id: 'masoretes',
      era: 'The Masoretes',
      date: 'c. 900 AD',
      spelling: 'שְׁלֹמֹה',
      sounds: [...s('sh:ʃ', 'a:ă', 'l:l', 'o1:oː'), stress(), ...s('m:m', 'o2:oː')],
      soundsLike: "sh'-loh-MOH, a quick a",
    },
    {
      id: 'sephardi',
      era: 'Sephardi reading',
      date: '1500s',
      spelling: 'שְׁלֹמֹה',
      sounds: [...s('sh:ʃ', 'a:ĕ', 'l:l', 'o1:o'), stress(), ...s('m:m', 'o2:o')],
      soundsLike: "sh'-loh-MOH, a quick e",
    },
    {
      id: 'today',
      era: 'Today',
      date: '',
      spelling: 'שלמה',
      sounds: [...s('sh:ʃ', 'l:l', 'o1:o'), stress(), ...s('m:m', 'o2:o')],
      soundsLike: 'shloh-MOH',
    },
  ],
};

export const SOUND_HISTORIES: Record<string, WordHistory> = { reason: REASON, knight: KNIGHT, prove: PROVE, kokhav: KOKHAV, justice: JUSTICE, shlomo: SHLOMO };

/** The word a `sound-changes` demo shows when it doesn't name one. */
export const DEFAULT_SOUND_HISTORY = 'reason';
