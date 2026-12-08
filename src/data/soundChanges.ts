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
      id: '1500s',
      era: 'Early Modern English',
      date: 'c. 1500s',
      spelling: 'reason',
      sounds: [stress(), ...s('r:r', 'a:eː', 't:z', 'o:ə', 'n:n')],
      soundsLike: 'RAY-zn',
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

export const SOUND_HISTORIES: Record<string, WordHistory> = { reason: REASON };

/** The word a `sound-changes` demo shows when it doesn't name one. */
export const DEFAULT_SOUND_HISTORY = 'reason';
