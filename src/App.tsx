import { useEffect, useMemo, useRef, useState } from 'react';
import { speaker } from './audio/speaker';
import { useSpeaker } from './audio/useSpeaker';
import { cloud } from './cloud/cloud';
import { useCloudStatus } from './cloud/useCloud';
import { cardsInGroup, DeckScreen } from './components/DeckScreen';
import { CourseOutline } from './components/CourseOutline';
import { DevChips, useUnlockAll } from './components/DevChips';
import { LessonScreen } from './components/LessonScreen';
import { LockedLesson } from './components/LockedLesson';
import { Reference } from './components/Reference';
import { SignInScreen } from './components/SignInScreen';
import { ui } from './copy/content';
import { Markdown } from './copy/Markdown';
import { isTypingTarget, StudySession, type StudyMode } from './components/StudySession';
import { StreakBadge } from './components/Streak';
import { SyncPanel } from './components/SyncPanel';
import { content } from './data';
import { LOOK_ALIKES, course } from './data/course';
import { ONBOARDING } from './data/onboarding';
import { buildDecks } from './engine/decks';
import { buildCourse, lessonsIn, lockedBy, type Lesson } from './engine/lessons';
import { addReading, ROUNDS_TO_COMPLETE, stillMissed, type WordPractice } from './engine/words';
import { isDue, isNew, planSession, schedule, shuffle, type Grade } from './engine/srs';
import { loadSignInSkipped, loadState, saveSignInSkipped, saveState, type Settings } from './engine/storage';
import { dayKey, extendStreak, practicedToday, streakEvent, streakLength, type StreakEvent } from './engine/streak';
import { mergeRemote } from './engine/sync';

type View =
  | { name: 'home' }
  | { name: 'deck'; deckId: string }
  | { name: 'session'; deckId: string; mode: StudyMode; queue: string[]; run: number }
  | { name: 'lesson'; lessonId: string; run: number };

/**
 * The home screen's tabs. Legacy holds the flashcard decks from an earlier
 * version of the app, and Settings until it gets a place in the header.
 */
type HomeTab = 'lessons' | 'reference' | 'legacy';
const HOME_TABS: { id: HomeTab; label: string }[] = [
  { id: 'lessons', label: 'Lessons' },
  { id: 'reference', label: 'Reference' },
  { id: 'legacy', label: 'Legacy' },
];

export function App() {
  const decks = useMemo(() => buildDecks(content), []);
  const sections = useMemo(() => buildCourse(course, content.letters), []);
  const allLessons = useMemo(() => lessonsIn(sections), [sections]);
  const [saved, setSaved] = useState(loadState);
  const [view, setView] = useState<View>({ name: 'home' });
  // Kept here, not in the home screen, so coming back from a deck lands on the Legacy tab again.
  const [homeTab, setHomeTab] = useState<HomeTab>('lessons');
  const [groups, setGroups] = useState<Record<string, string | null>>({});
  const speakerState = useSpeaker();
  const cloudStatus = useCloudStatus();
  const [signInSkipped, setSignInSkipped] = useState(loadSignInSkipped);
  const signedIn = 'user' in cloudStatus;
  const { progress, settings, lessons, practice } = saved;
  // Dev tools only: every lesson open, for testing.
  const unlockAll = useUnlockAll();
  // Bumped at local midnight and on coming back to the tab, so "today" (the streak, cards due) is redrawn.
  const [, setClock] = useState(0);
  const now = Date.now();
  const today = dayKey(now);
  const streak = streakLength(saved.streak, today);

  const savedRef = useRef(saved);
  savedRef.current = saved;

  useEffect(() => {
    saveState(saved);
    cloud.schedulePush();
  }, [saved]);
  useEffect(() => {
    void cloud.start({
      getLocal: () => savedRef.current,
      applyRemote: (remote) => setSaved((s) => mergeRemote(s, remote)),
    });
  }, []);
  useEffect(() => {
    const tick = () => setClock((c) => c + 1);
    const midnight = new Date();
    midnight.setHours(24, 0, 1, 0);
    const timer = setTimeout(tick, midnight.getTime() - Date.now());
    const onVisible = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', tick);
    };
  }, [today]);
  useEffect(() => {
    speaker.rate = settings.speechRate;
  }, [settings.speechRate]);
  // Signing in undoes "continue without signing in", so signing out shows the sign-in screen again.
  useEffect(() => {
    if (signedIn && signInSkipped) {
      saveSignInSkipped(false);
      setSignInSkipped(false);
    }
  }, [signedIn, signInSkipped]);

  // ---------- Onboarding: sign in (screen 1), then straight into the first lesson ----------
  const onboardingPending = (saved.onboarding?.version ?? 0) < ONBOARDING.version;
  const startOnboarding = () => {
    setSaved((s) => ({ ...s, onboarding: { version: ONBOARDING.version, at: Date.now() } }));
    setView({ name: 'lesson', lessonId: ONBOARDING.lessonId, run: 0 });
  };
  // Signed in (or no cloud sync): open the lesson. After signing in, wait for the
  // synced state first: an account that already went through onboarding skips it.
  const readyToOnboard = cloudStatus.state === 'off' || (signedIn && cloudStatus.state !== 'connecting');
  useEffect(() => {
    if (!onboardingPending || !readyToOnboard) return;
    // A tick later, so state merged from the cloud in the same update has landed.
    const timer = setTimeout(() => {
      if ((savedRef.current.onboarding?.version ?? 0) < ONBOARDING.version) startOnboarding();
    }, 0);
    return () => clearTimeout(timer);
  }, [onboardingPending, readyToOnboard]);

  // Esc = back, from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || isTypingTarget(e.target)) return;
      if (view.name === 'session') setView({ name: 'deck', deckId: view.deckId });
      else if (view.name !== 'home') setView({ name: 'home' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  const updateSettings = (patch: Partial<Settings>) =>
    setSaved((s) => ({ ...s, settings: { ...s.settings, ...patch }, settingsUpdatedAt: Date.now() }));

  // The first finish is kept; finishing again changes nothing.
  const completeLesson = (lessonId: string) =>
    setSaved((s) => (s.lessons[lessonId] ? s : { ...s, lessons: { ...s.lessons, [lessonId]: { completedAt: Date.now() } } }));

  /**
   * A round of a words lesson is over: count it, keep its missed words, add its
   * reading to the totals, and complete the lesson at ROUNDS_TO_COMPLETE.
   */
  const finishRound = (lessonId: string, round: WordPractice) =>
    setSaved((s) => {
      const now = Date.now();
      const before = s.practice[lessonId];
      const rounds = (before?.rounds ?? 0) + 1;
      const record = {
        rounds,
        missed: stillMissed(before?.missed ?? [], round),
        updatedAt: now,
        reading: addReading(before?.reading, round.reading),
      };
      const complete = rounds >= ROUNDS_TO_COMPLETE && !s.lessons[lessonId];
      return {
        ...s,
        practice: { ...s.practice, [lessonId]: record },
        lessons: complete ? { ...s.lessons, [lessonId]: { completedAt: now } } : s.lessons,
      };
    });

  /**
   * A lesson or a round of practice was finished: today counts toward the streak.
   * Returns how the streak changed just now (null if today already counted).
   * The number to show comes from saved state, so the end screen and the header
   * always agree.
   */
  const recordPractice = (): StreakEvent | null => {
    const day = dayKey(Date.now());
    const before = savedRef.current.streak;
    const event = streakEvent(before, day);
    if (!event) return null;
    savedRef.current = { ...savedRef.current, streak: extendStreak(before, day) };
    setSaved((s) => ({ ...s, streak: extendStreak(s.streak, day) }));
    return event;
  };

  const openLesson = (lessonId: string) =>
    setView((v) => ({ name: 'lesson', lessonId, run: v.name === 'lesson' ? v.run + 1 : 0 }));

  const onGrade = (cardId: string, grade: Grade) =>
    setSaved((s) => ({ ...s, progress: { ...s.progress, [cardId]: schedule(s.progress[cardId], grade, Date.now()) } }));

  const startSession = (deckId: string, mode: StudyMode, run = 0) => {
    const deck = decks.find((d) => d.id === deckId)!;
    const ids = cardsInGroup(deck, groups[deckId] ?? null).map((c) => c.id);
    let queue: string[];
    if (mode === 'practice') queue = shuffle(ids);
    else {
      const plan = planSession(ids, saved.progress, settings.newPerSession, Date.now());
      queue = [...shuffle(plan.due), ...shuffle(plan.fresh)];
    }
    setView({ name: 'session', deckId, mode, queue, run });
  };

  const deck = 'deckId' in view ? decks.find((d) => d.id === view.deckId) : undefined;
  const lessonIndex = view.name === 'lesson' ? allLessons.findIndex((l) => l.id === view.lessonId) : -1;
  /** The lesson to complete before this one opens; none while dev tools unlock everything. */
  const lockOf = (lesson: Lesson) => (unlockAll ? undefined : lockedBy(lesson, lessons, allLessons));
  const lockedLesson = lessonIndex >= 0 ? lockOf(allLessons[lessonIndex]) : undefined;

  // The sign-in screen: for signed-out visitors who haven't chosen to continue
  // without signing in, and for everyone signed out who hasn't onboarded at the
  // current version. While a new sign-in is loading its synced state during
  // onboarding, it stays up (as a splash) so the home screen doesn't flash past.
  const signedOut = cloudStatus.state === 'loading' || cloudStatus.state === 'signed-out';
  const loadingSignIn = onboardingPending && cloudStatus.state === 'connecting';
  if ((signedOut && (!signInSkipped || onboardingPending)) || loadingSignIn) {
    return (
      <>
        <SignInScreen
          checking={cloudStatus.state === 'loading' || loadingSignIn}
          error={cloudStatus.state === 'signed-out' ? cloudStatus.error : undefined}
          onSkip={() => {
            saveSignInSkipped(true);
            setSignInSkipped(true);
            if (onboardingPending) startOnboarding();
          }}
        />
        <DevChips />
      </>
    );
  }

  return (
    <div className="app">
      <header className="top">
        <button type="button" className="brand" onClick={() => setView({ name: 'home' })}>
          <span lang="he" dir="rtl" className="he">
            עִבְרִית
          </span>{' '}
          <span className="brand-text">Biblical Hebrew</span>
        </button>
        <nav>
          {view.name !== 'home' && (
            <button type="button" className="link" onClick={() => setView(view.name === 'session' ? { name: 'deck', deckId: view.deckId } : { name: 'home' })}>
              ← Back <kbd>Esc</kbd>
            </button>
          )}
          <StreakBadge count={streak} today={practicedToday(saved.streak, today)} />
        </nav>
      </header>

      <main>
        {speakerState.stalled && (
          <p className="notice" role="status" data-testid="speech-stalled">
            Speech isn't responding. The browser accepted the request but your system never started speaking. If other
            apps are silent too, your computer's audio output is stuck; restarting the browser or computer usually fixes it.
          </p>
        )}
        {view.name === 'home' && (
          <>
            <div className="tabs home-tabs" role="tablist">
              {HOME_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={homeTab === t.id}
                  className={`tab ${homeTab === t.id ? 'on' : ''}`}
                  onClick={() => setHomeTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {homeTab === 'lessons' && (
              <section className="home-section">
                <CourseOutline
                  sections={sections}
                  done={lessons}
                  practice={practice}
                  upNext={allLessons.find((l) => !lessons[l.id])?.id}
                  lockOf={lockOf}
                  onOpen={openLesson}
                />
              </section>
            )}

            {homeTab === 'reference' && <Reference />}

            {homeTab === 'legacy' && (
              <>
                <section className="home-section">
                  <h2>Flashcards</h2>
                  <Markdown copy={ui('home.legacy-note')} className="muted small" />
                  <ul className="deck-list">
                    {decks.map((d) => {
                      const due = d.cards.filter((c) => isDue(c.id, progress, now)).length;
                      const fresh = d.cards.filter((c) => isNew(c.id, progress)).length;
                      return (
                        <li key={d.id}>
                          <button type="button" className="deck-tile" onClick={() => setView({ name: 'deck', deckId: d.id })}>
                            <span className="deck-title">{d.title}</span>
                            <span className="muted small">{d.subtitle}</span>
                            <span className="deck-counts">
                              <span className={due ? 'due' : ''}>{due} due</span> · {fresh} new · {d.cards.length} cards
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>

                <section className="settings">
                  <h2>Settings</h2>
                  <SyncPanel />
                  <label>
                    New cards per session
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={settings.newPerSession}
                      onChange={(e) => updateSettings({ newPerSession: Math.max(0, Number(e.target.value) || 0) })}
                    />
                  </label>
                  <label>
                    Speech rate
                    <select value={settings.speechRate} onChange={(e) => updateSettings({ speechRate: Number(e.target.value) })}>
                      <option value={0.6}>Slow</option>
                      <option value={0.8}>Relaxed</option>
                      <option value={1}>Normal</option>
                    </select>
                  </label>
                  <label className="check">
                    <input type="checkbox" checked={settings.autoPlay} onChange={(e) => updateSettings({ autoPlay: e.target.checked })} />
                    Play audio automatically when a card appears
                  </label>
                  <p className="muted small" data-testid="voice-status">
                    {speakerState.voiceName
                      ? `Voice: ${speakerState.voiceName}`
                      : 'No Hebrew speech voice found. Audio buttons are disabled except for recorded files. On macOS, add the "Carmit" voice in System Settings → Accessibility → Spoken Content.'}
                  </p>
                </section>
              </>
            )}
          </>
        )}

        {view.name === 'deck' && deck && (
          <DeckScreen
            deck={deck}
            group={groups[deck.id] ?? null}
            progress={progress}
            newPerSession={settings.newPerSession}
            now={now}
            onGroup={(g) => setGroups((s) => ({ ...s, [deck.id]: g }))}
            onStart={(mode) => startSession(deck.id, mode)}
          />
        )}

        {view.name === 'session' && deck && (
          <StudySession
            key={view.run}
            deck={deck}
            queue={view.queue}
            mode={view.mode}
            autoPlay={settings.autoPlay}
            onGrade={onGrade}
            onExit={() => setView({ name: 'deck', deckId: deck.id })}
            onRestart={() => startSession(deck.id, view.mode, view.run + 1)}
          />
        )}

        {view.name === 'lesson' && lessonIndex >= 0 && lockedLesson && (
          <LockedLesson
            lesson={allLessons[lessonIndex]}
            required={lockedLesson}
            rounds={practice[lockedLesson.id]?.rounds ?? 0}
            onOpen={openLesson}
          />
        )}

        {view.name === 'lesson' && lessonIndex >= 0 && !lockedLesson && (
          <LessonScreen
            key={`${view.lessonId}#${view.run}`}
            lesson={allLessons[lessonIndex]}
            next={allLessons[lessonIndex + 1]}
            lookAlikes={LOOK_ALIKES}
            autoPlay={settings.autoPlay}
            onComplete={completeLesson}
            practice={practice[allLessons[lessonIndex].id]}
            completed={!!lessons[allLessons[lessonIndex].id]}
            onRound={finishRound}
            onPractice={recordPractice}
            streak={streak}
            onOpen={openLesson}
            onExit={() => setView({ name: 'home' })}
          />
        )}

      </main>
      <DevChips />
    </div>
  );
}
