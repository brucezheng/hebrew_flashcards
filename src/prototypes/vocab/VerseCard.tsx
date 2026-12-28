// The verse of the day's card on the app's Home, first, as the verse would
// open the app each day. Dev tools only, like the rest of src/prototypes/vocab/:
// App.tsx loads it in those builds only. It opens the verse at /vocab/verse.

import { Link } from '../../router/router';
import { protoCopy } from './copy';
import { DAY_ONE, dayVerse } from './dayVerse';

export default function VerseCard() {
  return (
    <Link to={{ name: 'vocab', screen: 'verse' }} className="home-card" data-testid="home-verse">
      <span className="home-card-label">Verse of the day · Day 1</span>
      <span className="home-card-title">{dayVerse(DAY_ONE).line.ref}</span>
      <span className="home-card-status">{protoCopy('verse', 'home').text.trim()}</span>
      <span className="home-card-go">Start →</span>
    </Link>
  );
}
