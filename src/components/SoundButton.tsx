// A button that plays one of the Doubling Dagesh lesson's recordings.

import { speaker } from '../audio/speaker';
import { LESSON_SOUNDS, type LessonSound } from '../data/lessonSounds';
import { SpeakerIcon } from './Hebrew';

speaker.addSounds(LESSON_SOUNDS);

export function SoundButton({ sound, label }: { sound: LessonSound; label: string }) {
  return (
    <button type="button" className="play" aria-label={label} title="Play" onClick={() => speaker.speak(sound)}>
      <SpeakerIcon />
    </button>
  );
}
