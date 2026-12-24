import { useEffect, useRef } from 'react';
import { speaker } from '../audio/speaker';
import { ui, type UiKey } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { DAGESH, isMark, SHIN_DOT, SIN_DOT } from '../engine/hebrew';
import type { LessonItem } from '../engine/lessons';
import type { VowelLength, VowelQuality } from '../engine/types';
import { readingsOf } from '../engine/words';
import { He, ItemGlyph, PlayButton } from './Hebrew';
import type { CardPart } from './cardParts';
import { Translits } from './Translit';

const LENGTH_KEYS: Record<VowelLength, UiKey> = { long: 'vowels.long', short: 'vowels.short', reduced: 'vowels.reduced' };
/** A vowel length as the grammar books' label: Long, Short, Extra-short. */
export const lengthLabel = (length: VowelLength) => ui(LENGTH_KEYS[length]).text.trim();

/** A vowel quality as the lessons write it: the vowel, in italics (an *e* vowel). */
export const QualityLabel = ({ quality }: { quality: VowelQuality }) => <em className="vowel-quality">{quality}</em>;

/** A word's first letter, with its points, and the rest of it. */
function splitFirst(word: string): [string, string] {
  let end = 1;
  while (end < word.length && isMark(word[end])) end++;
  return [word.slice(0, end), word.slice(end)];
}

/** A letter with its points, keeping only the ones that belong to the letter: dagesh and the shin or sin dot. */
const withoutVowels = (letter: string) => [...letter].filter((ch) => !isMark(ch) || ch === DAGESH || ch === SHIN_DOT || ch === SIN_DOT).join('');

/**
 * A letter's page in a lesson: its name (in Hebrew, starting with the letter
 * itself in red but not its vowel mark, then in English), the letter, how it
 * sounds and is written, and a tip. With `focus`, the other parts are dimmed. A vowel mark's page is the
 * same, with the mark on Alef; its Hebrew name starts with the mark, too (קָמָץ),
 * and there only the mark is red. In a lesson that asks it, the page shows the
 * vowel's quality as well as its length.
 */
export function TeachCard({ item, autoPlay, focus }: { item: LessonItem; autoPlay: boolean; focus?: CardPart }) {
  // Read through a ref: turning auto-play on in Settings applies from the next
  // card, rather than speaking the card already showing.
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;
  useEffect(() => {
    if (autoPlayRef.current) speaker.speak(item.hebrewName);
  }, [item]);
  const part = (name: CardPart) => ({ 'data-part': name, 'data-dim': focus && focus !== name ? '' : undefined });
  const [first, rest] = splitFirst(item.hebrewName);
  return (
    <div className="card teach-card">
      <div className="card-front teach-name" {...part('name')}>
        <p className="gloss">
          <He className="teach-hebrew-name">
            {item.carrier && first.includes(item.id) ? (
              // A vowel mark's name starts with that mark: only the mark is red.
              // (Not every one does: חֲטַף סֶגּוֹל starts with a Hataf patah, so nothing's red.)
              <>
                <span className="red-vowel" aria-hidden="true">
                  <span className="red-vowel-form">{first}</span>
                  <span className="red-vowel-letter">{first.replace(item.id, '')}</span>
                </span>
                <span className="visually-hidden">{first}</span>
              </>
            ) : item.carrier ? (
              first
            ) : (
              // A letter's name starts with that letter: it's red, its vowel mark isn't (בֵּית).
              <>
                <span className="red-letter" aria-hidden="true">
                  <span>{first}</span>
                  <span className="red-letter-letter">{withoutVowels(first)}</span>
                </span>
                <span className="visually-hidden">{first}</span>
              </>
            )}
            {rest}
          </He>{' '}
          {/* The play button hangs just after the English name, so the name itself stays centered, on one line or two. */}
          <span className="teach-english-name">
            {item.name}
            <PlayButton text={item.hebrewName} label={`Say ${item.name}`} />
          </span>
        </p>
      </div>
      <div className="teach-front" {...part('letter')}>
        <ItemGlyph item={item} className="teach-glyph" />
      </div>
      <div className="card-back">
        <dl className="details">
          <div {...part('sound')}>
            <dt>Pronunciation</dt>
            <dd>{item.sound}</dd>
          </div>
          <div {...part('translit')}>
            <dt>Transliteration</dt>
            <dd>
              <Translits readings={readingsOf(item)} />
            </dd>
          </div>
          {item.quality && (
            <div>
              <dt>{ui('vowels.quality').text.trim()}</dt>
              <dd>
                <QualityLabel quality={item.quality} />
              </dd>
            </div>
          )}
          {item.length && (
            <div>
              <dt>{ui('vowels.length').text.trim()}</dt>
              <dd>{lengthLabel(item.length)}</dd>
            </div>
          )}
        </dl>
        <div {...part('tip')}>
          <Markdown copy={item.tip} className="teach-tip" />
        </div>
      </div>
    </div>
  );
}
