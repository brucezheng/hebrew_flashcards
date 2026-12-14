// Letters as tiles, each over its name and sound. Click a tile to hear its name;
// Play says them one after another, lighting up each tile as it's said. The
// "Your letters" screen at the end of a letters lesson reads left to right, from
// the left edge, so a lesson's few letters don't sit far off on the right. The
// whole alphabet (AlphabetChart, the `alphabet-chart` demo) reads left to right
// too, the same way as the family tree, so Alef sits where A does, on the same white cards as the tree's letters. A lesson's letters there
// are in red, and Play says only those.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { ui } from '../copy/content';
import { letters } from '../data/alphabet';
import { alphabetChart, chartMarks, soundLabel } from '../engine/chart';
import type { TaughtLetter } from '../engine/lessons';
import { He } from './Hebrew';

type ChartLetter = Pick<TaughtLetter, 'id' | 'name' | 'hebrewName' | 'translit' | 'also' | 'sound'>;

interface Props {
  items: ChartLetter[];
  /**
   * How to draw a tile's letter, in place of the letter itself. A tile is keyed
   * by `tile(item)`, by default its letter: give two forms of a letter the same
   * key and switching between them changes the tile rather than replacing it.
   */
  glyph?: (item: ChartLetter) => ReactNode;
  tile?: (item: ChartLetter) => string;
  /** Letters (by id) shown in red. When there are any, Play says only these. */
  marked?: string[];
  /** The whole alphabet: eight to a row, like a printed chart. */
  alphabet?: boolean;
  /** Describes the chart for screen readers. */
  label?: string;
  /** Whether each tile shows its sound under its name ("b/v"). */
  sounds?: boolean;
  /** Whether there's a Play button to say them all. */
  playAll?: boolean;
  /** What to show under a tile's name, in place of its sound ("b/v"). */
  subtitle?: (item: ChartLetter) => ReactNode;
}

export function LetterChart({ items, marked = [], alphabet = false, label, glyph, tile = (item) => item.id, sounds = true, playAll = true, subtitle }: Props) {
  const sp = useSpeaker();
  /** The tile being said, while one is (by `tile`, so it stays lit if the tile's letter changes). */
  const [current, setCurrent] = useState<string | null>(null);
  /** Whether Play started what's playing (rather than a click on one tile). */
  const [playingAll, setPlayingAll] = useState(false);
  /** Whether what's playing is this chart's, so leaving the page stops it. */
  const ours = useRef(false);
  /** Whether this chart's last run hit a voice failure, so the notice shows under the chart that hit it. */
  const [failedHere, setFailedHere] = useState(false);
  useEffect(
    () => () => {
      if (ours.current) speaker.stop();
    },
    [],
  );

  // Once audio plays again the failure is over: a later one elsewhere isn't this chart's.
  useEffect(() => {
    if (!sp.failed) setFailedHere(false);
  }, [sp.failed]);

  const toPlay = marked.length ? items.filter((i) => marked.includes(i.id)) : items;
  /** Counts this chart's runs, so the end of one that a new one replaced changes nothing. */
  const runs = useRef(0);
  const play = (list: ChartLetter[], all: boolean) => {
    const run = ++runs.current;
    ours.current = true;
    setPlayingAll(all);
    setFailedHere(false);
    const failuresBefore = speaker.failures;
    sp.speakEach(
      list.map((i) => i.hebrewName),
      (index) => {
        if (run !== runs.current) return;
        if (index === null) {
          ours.current = false;
          setPlayingAll(false);
          setFailedHere(speaker.failures !== failuresBefore);
        }
        setCurrent(index === null ? null : tile(list[index]));
      },
    );
  };
  const playable = toPlay.some((i) => sp.canPlay(i.hebrewName));

  return (
    <div className={`letter-chart${alphabet ? ' alphabet' : ''}`}>
      <ul className="letter-chart-grid" aria-label={label}>
        {items.map((item) => {
          const classes = ['letter-tile', marked.includes(item.id) && 'marked', current === tile(item) && 'playing'];
          return (
            <li key={tile(item)}>
              <button
                type="button"
                className={classes.filter(Boolean).join(' ')}
                disabled={!sp.canPlay(item.hebrewName)}
                title={`Hear "${item.name}"`}
                aria-current={current === tile(item) ? 'true' : undefined}
                onClick={() => play([item], false)}
              >
                {glyph ? glyph(item) : <He>{item.id}</He>}
                <span className="letter-tile-name">{item.name}</span>
                {sounds && <span className="letter-tile-sound">{subtitle ? subtitle(item) : soundLabel(item)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {playAll && (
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
      )}
      {/* Gone again once anything plays (sp.failed clears when speech starts). */}
      {failedHere && sp.failed && !sp.stalled && (
        <p className="letter-chart-failed muted small" role="status" data-testid="speech-failed">
          {ui('speech.failed').text.trim()}
        </p>
      )}
    </div>
  );
}

/**
 * The whole alphabet, for lesson pages: `![…](demo:alphabet-chart)`, or
 * `![…](demo:alphabet-chart?letters=כלמנ)` to put a lesson's letters in red.
 * `play=no` leaves out the Play button, and `sounds=no` the sound under each name.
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
  return <LetterChart items={items} marked={marked} alphabet label={alt} playAll={params.play !== 'no'} sounds={params.sounds !== 'no'} />;
}
