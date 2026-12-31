// The verse of the day's card on the app's Home, first, as the verse would
// open the app each day. Dev tools only, like the rest of src/vocab/:
// App.tsx loads it in those builds only. It opens the verse at /vocab/verse.
// Which day it is only matters for testing, so only dev tools show it, and
// learners won't once this launches.

import { DEV_TOOLS } from '../components/DevChips';
import { Link } from '../router/router';
import { vocabCopy } from './copy';
import { DAY_ONE, dayVerse } from './dayVerse';

export default function VerseCard() {
  return (
    <Link to={{ name: 'vocab', screen: 'verse' }} className="home-card" data-testid="home-verse">
      <span className="home-card-label">Verse of the day{DEV_TOOLS && ' · Day 1'}</span>
      <span className="home-card-title">{dayVerse(DAY_ONE).line.ref}</span>
      <span className="home-card-status">{vocabCopy('verse', 'home').text.trim()}</span>
      <span className="home-card-go">Start →</span>
    </Link>
  );
}
