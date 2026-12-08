// Letters as tiles, each over its name and sound. Click a tile to hear its name;
// Play says them one after another, lighting up each tile as it's said. The
// "Your letters" screen at the end of a letters lesson reads right to left, the
// way Hebrew does. The whole alphabet (AlphabetChart, the `alphabet-chart` demo)
// reads left to right, the same way as the family tree, so Alef sits where A
// does, on the same white cards as the tree's letters. A lesson's letters there
// are in red, and Play says only those.

import { useEffect, useMemo, useRef, useState } from 'react';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { letters } from '../data/alphabet';
import { alphabetChart, chartMarks, soundLabel } from '../engine/chart';
import { nfc } from '../engine/hebrew';
import { taughtLetter, type TaughtLetter } from '../engine/lessons';
import { letterClusters } from '../engine/words';
import { He } from './Hebrew';

type ChartLetter = Pick<TaughtLetter, 'id' | 'name' | 'hebrewName' | 'translit' | 'also' | 'sound'>;

interface Props {
  items: ChartLetter[];
  /** Letters (by id) shown in red. When there are any, Play says only these. */
  marked?: string[];
  /** The whole alphabet: eight to a row, like a printed chart. */
  alphabet?: boolean;
  /** Describes the chart for screen readers. */
  label?: string;
}

export function LetterChart({ items, marked = [], alphabet = false, label }: Props) {
  const sp = useSpeaker();
  /** The letter being said, while one is. */
  const [current, setCurrent] = useState<string | null>(null);
  /** Whether Play started what's playing (rather than a click on one tile). */
  const [playingAll, setPlayingAll] = useState(false);
  /** Whether what's playing is this chart's, so leaving the page stops it. */
  const ours = useRef(false);
  useEffect(
    () => () => {
      if (ours.current) speaker.stop();
    },
    [],
  );

  const toPlay = marked.length ? items.filter((i) => marked.includes(i.id)) : items;
  const play = (list: ChartLetter[], all: boolean) => {
    ours.current = true;
    setPlayingAll(all);
    sp.speakEach(
      list.map((i) => i.hebrewName),
      (index) => {
        if (index === null) {
          ours.current = false;
          setPlayingAll(false);
        }
        setCurrent(index === null ? null : list[index].id);
      },
    );
  };
  const playable = toPlay.some((i) => sp.canPlay(i.hebrewName));

  return (
    <div className={`letter-chart${alphabet ? ' alphabet' : ''}`}>
      <ul className="letter-chart-grid" aria-label={label}>
        {items.map((item) => {
          const classes = ['letter-tile', marked.includes(item.id) && 'marked', current === item.id && 'playing'];
          return (
            <li key={item.id}>
              <button
                type="button"
                className={classes.filter(Boolean).join(' ')}
                disabled={!sp.canPlay(item.hebrewName)}
                title={`Hear "${item.name}"`}
                aria-current={current === item.id ? 'true' : undefined}
                onClick={() => play([item], false)}
              >
                <He>{item.id}</He>
                <span className="letter-tile-name">{item.name}</span>
                <span className="letter-tile-sound">{soundLabel(item)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="letter-chart-bar">
        <button
          type="button"
          className="secondary letter-chart-play"
          disabled={!playable}
          title={playable ? undefined : 'No Hebrew voice available'}
          onClick={() => (playingAll ? sp.stop() : play(toPlay, true))}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            {playingAll ? <rect x="3" y="3" width="10" height="10" rx="1.5" /> : <path d="M4 2.5v11l9.5-5.5z" />}
          </svg>
          {playingAll ? 'Stop' : marked.length ? "Play this lesson's letters" : 'Play all'}
        </button>
      </div>
    </div>
  );
}

/**
 * The whole alphabet, for lesson pages: `![…](demo:alphabet-chart)`, or
 * `![…](demo:alphabet-chart?letters=כלמנ)` to put a lesson's letters in red.
 */
export function AlphabetChart({ alt, params = {} }: { alt: string; params?: Record<string, string> }) {
  const items = useMemo(() => alphabetChart(letters), []);
  const marked = useMemo(() => {
    try {
      return chartMarks(params.letters);
    } catch {
      return []; // a typo in the copy: the content tests catch it
    }
  }, [params.letters]);
  return <LetterChart items={items} marked={marked} alphabet label={alt} />;
}

/**
 * A few letters as tiles, each as its own card, one sound: for a lesson page,
 * `![…](demo:letter-tiles?letters=בּב)` shows Bet b beside Vet v. They read
 * right to left, like the "Your letters" screen.
 */
export function LetterTiles({ alt, params = {} }: { alt: string; params?: Record<string, string> }) {
  const items = useMemo(() => tileLetters(params.letters), [params.letters]);
  return (
    <div className="letter-tiles">
      <LetterChart items={items} label={alt} />
    </div>
  );
}

const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));

/** The letters a `letter-tiles` demo shows, from its `letters` parameter; throws on one with no card. */
export function tileLetters(param: string | undefined): TaughtLetter[] {
  return letterClusters((param ?? '').replace(/\s/g, '')).map((letter) => {
    const found = taughtLetter(letter, byLetter, true);
    if (!found) throw new Error(`No letter ${letter} in the alphabet data`);
    return found;
  });
}
