// A practice's record at a glance, on Practice's recommended card and above a
// practice's intro: the rounds done, the fastest round's letters (or syllables) a minute, and
// how much has been read (or, in a syllable splitting practice, how many words
// and syllables were split). Reps and speed only, never how many were right.

import type { Lesson } from '../engine/lessons';
import { passageDone, type ReadTogether } from '../engine/phraseReading';
import { addReading } from '../engine/words';
import type { PracticeRecord } from '../engine/storage';

const count = (n: number) => n.toLocaleString('en');

export function PracticeStats({
  lesson,
  record,
  completed,
  best: showBest = true,
  verses,
  together,
}: {
  lesson: Lesson;
  record?: PracticeRecord;
  completed: boolean;
  /** Whether to show the fastest round. The end of a round leaves it out: it says how fast that round was, and the best if it wasn't it. */
  best?: boolean;
  /** A phrase practice's end of round: how many verses its rounds have read, shown in place of the rounds done (how much of the passage is read says how far along it is). */
  verses?: number;
  /**
   * A reading practice: what all the reading practices have read between them (readingTogether). Its words and letters
   * read are these, shared with the others, as are the verses at the end of a round; how far through its own passage it
   * is, and its best speed, stay its own.
   */
  together?: ReadTogether;
}) {
  const rounds = record?.rounds ?? 0;
  if (rounds === 0) return null;
  const toComplete = lesson.rounds?.toComplete ?? rounds;
  // Saved totals as addReading cleans them, adding nothing: a count an older version saved as null (NaN) is 0, and a missing best is none.
  const own = record?.reading && addReading(record.reading, { words: 0, letters: 0, ms: 0 });
  const totals = own && together ? { ...own, words: together.words, letters: together.letters } : own;
  const best = totals?.best[0];
  const stats: { value: string; label: string; id: string }[] = [
    verses !== undefined
      ? { id: 'verses', value: count(verses), label: `verse${verses === 1 ? '' : 's'} read` }
      : lesson.rounds?.phrases
        ? // How much of the passage is read says how far along a phrase practice is, as on the end of its rounds (VersesRead).
          { id: 'passage', value: `${passageDone(lesson.rounds.phrases, rounds, lesson.rounds.passage?.ramp)}%`, label: 'done' }
        : { id: 'rounds', value: completed ? count(rounds) : `${rounds} of ${toComplete}`, label: `round${rounds === 1 && completed ? '' : 's'} done` },
  ];
  if (showBest && best !== undefined) stats.push({ id: 'best', value: count(Math.round(best)), label: lesson.rounds?.split ? 'best syllables/min' : 'best letters/min' });
  // A syllable splitting practice splits words and reads no letters.
  if (lesson.rounds?.split) {
    if (totals && totals.words > 0) stats.push({ id: 'words', value: count(totals.words), label: 'words split' });
    if (totals?.syllables) stats.push({ id: 'syllables', value: count(totals.syllables), label: 'syllables split' });
  } else if (totals && totals.letters > 0) {
    // A letters practice reads no words.
    if (!lesson.rounds?.lettersOnly) stats.push({ id: 'words', value: count(totals.words), label: 'words read' });
    stats.push({ id: 'letters', value: count(totals.letters), label: 'letters read' });
  }
  return (
    <dl className="practice-stats" data-testid="practice-stats">
      {stats.map((s) => (
        <div key={s.id} className="practice-stat" data-stat={s.id}>
          <dt>{s.label}</dt>
          <dd>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
