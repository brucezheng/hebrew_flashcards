// The verse of the day's card on the app's Home, first, as the verse would
// open the app each day: today's day (days.ts), or nothing once the ready days
// have run out. Dev tools only, like the rest of src/vocab/: App.tsx loads it in
// those builds only. It opens the verse at /vocab/verse.

import { Link } from '../router/router';
import { vocabCopy } from './copy';
import { dayVerse } from './dayVerse';
import { todaysVerse } from './days';
import { loadVocab } from './store';

const copy = (name: string, key: string) => vocabCopy(name, key).text.trim();

export default function VerseCard() {
  const today = todaysVerse(loadVocab(), Date.now());
  if (!today) return null;
  return (
    <Link to={{ name: 'vocab', screen: 'verse' }} className="home-card" data-testid="home-verse" data-done={today.done || undefined}>
      <span className="home-card-label">{copy('vocab', 'next-verse').replace('{n}', String(today.day))}</span>
      <span className="home-card-title">{dayVerse(today.verse).line.ref}</span>
      <span className="home-card-status">{copy('verse', today.done ? 'home-done' : 'home')}</span>
      <span className="home-card-go">{today.done ? copy('verse', 'home-again') : copy('vocab', 'next-verse-go')} →</span>
    </Link>
  );
}
