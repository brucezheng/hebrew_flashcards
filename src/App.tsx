import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { SettingsMenu } from './components/Settings';
import { SignInScreen } from './components/SignInScreen';
import { useScrollTop } from './components/useScrollTop';
import { ui } from './copy/content';
import { Markdown } from './copy/Markdown';
import { isTypingTarget, StudySession, type StudyMode } from './components/StudySession';
import { StreakBadge } from './components/Streak';
import { entryState, goBack, Link, RouterProvider, useRouter } from './router/router';
import { routePath, type Known, type Route } from './router/routes';
import { content } from './data';
import { LOOK_ALIKES, course } from './data/course';
import { ONBOARDING } from './data/onboarding';
import { buildDecks } from './engine/decks';
import { buildCourse, lessonPageCount, lessonsIn, lockedBy, type Lesson } from './engine/lessons';
import { addReading, stillMissed, type WordPractice } from './engine/words';
import { isDue, isNew, planSession, schedule, shuffle, type Grade } from './engine/srs';
import { loadSignInSkipped, loadState, saveSignInSkipped, saveState, type Settings } from './engine/storage';
import { dayKey, extendStreak, practicedToday, streakEvent, streakLength, type StreakEvent } from './engine/streak';
import { mergeRemote } from './engine/sync';

/**
 * The home screen's tabs. The flashcard decks from an earlier version of the
 * app aren't one of them: they're at /legacy, for anyone who types it.
 */
const HOME_TABS: { route: Route; label: string }[] = [
  { route: { name: 'lessons' }, label: 'Lessons' },
  { route: { name: 'reference', tab: 'alphabet' }, label: 'Reference' },
];

export function App() {
  const decks = useMemo(() => buildDecks(content), []);
  const sections = useMemo(() => buildCourse(course, content.letters), []);
  const allLessons = useMemo(() => lessonsIn(sections), [sections]);
  const [saved, setSaved] = useState(loadState);
  const known = useMemo<Known>(() => {
    const lessonPages = new Map(allLessons.map((l) => [l.id, lessonPageCount(l)]));
    const deckGroups = new Map(decks.map((d) => [d.id, d.groups.map((g) => g.key)]));
    return { lessonPages: (id) => lessonPages.get(id), deckGroups: (id) => deckGroups.get(id) };
  }, [allLessons, decks]);
  const router = useRouter(known);
  const { route, navigate, up } = router;
  const run = router.state.run ?? 0;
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

  // A new screen opens at its top. Back and Forward return to where a screen was
  // scrolled, and so does going home any other way.
  const routeRef = useRef(route);
  routeRef.current = route;
  const homeScroll = useRef(0);
  useEffect(() => {
    // Only while home is showing: leaving it shortens the page, and the scroll that causes isn't the learner's.
    const onScroll = () => {
      if (routeRef.current.name === 'lessons') homeScroll.current = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // The path, not the query: choosing a drill chip isn't a new screen.
  useScrollTop(`${window.location.pathname}#${run}`, () => router.state.scroll ?? (route.name === 'lessons' ? homeScroll.current : 0));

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
    // In place of the address it opened on, so Back doesn't land somewhere that sends it here again.
    navigate({ name: 'lesson', lessonId: ONBOARDING.lessonId, page: 1 }, { replace: true });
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

  // Esc = up a level, from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isTypingTarget(e.target)) up();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [up]);

  const updateSettings = (patch: Partial<Settings>) =>
    setSaved((s) => ({ ...s, settings: { ...s.settings, ...patch }, settingsUpdatedAt: Date.now() }));

  // The first finish is kept; finishing again changes nothing.
  const completeLesson = (lessonId: string) =>
    setSaved((s) => (s.lessons[lessonId] ? s : { ...s, lessons: { ...s.lessons, [lessonId]: { completedAt: Date.now() } } }));

  /**
   * A round of a words lesson is over: count it, keep its missed words, add its
   * reading to the totals, and complete the lesson once it has had the rounds it takes.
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
      const toComplete = allLessons.find((l) => l.id === lessonId)?.rounds?.toComplete;
      const complete = toComplete !== undefined && rounds >= toComplete && !s.lessons[lessonId];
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

  /** Open a lesson. Opening the one that's showing starts it again from its intro. */
  const openLesson = (lessonId: string) => {
    const again = route.name === 'lesson' && route.lessonId === lessonId;
    navigate({ name: 'lesson', lessonId, page: 1 }, { state: { run: again ? run + 1 : 0 } });
  };

  /**
   * The lesson on screen moved to another of its pages. Back to the page this
   * one was opened from goes back in history, so its own Back button and the
   * browser's agree; any other page is a new entry.
   */
  const openPage = (page: number) => {
    if (route.name !== 'lesson') return;
    const to: Route = { ...route, page };
    if (entryState().from === routePath(to)) goBack();
    else navigate(to, { state: { run } });
  };

  const onGrade = (cardId: string, grade: Grade) =>
    setSaved((s) => ({ ...s, progress: { ...s.progress, [cardId]: schedule(s.progress[cardId], grade, Date.now()) } }));

  /** The cards for a session, in order: all of them shuffled to practice, or those due and some new to study. */
  const planQueue = (deckId: string, mode: StudyMode, group: string | null) => {
    const deck = decks.find((d) => d.id === deckId)!;
    const ids = cardsInGroup(deck, group).map((c) => c.id);
    if (mode === 'practice') return shuffle(ids);
    const plan = planSession(ids, savedRef.current.progress, savedRef.current.settings.newPerSession, Date.now());
    return [...shuffle(plan.due), ...shuffle(plan.fresh)];
  };
  const startSession = (deckId: string, mode: StudyMode, group: string | null) =>
    navigate({ name: 'session', deckId, mode, group }, { state: { queue: planQueue(deckId, mode, group) } });
  // A session opened from its address (a reload, a link) has no cards yet: plan them now.
  const queue = route.name === 'session' ? router.state.queue : undefined;
  useLayoutEffect(() => {
    if (route.name !== 'session' || queue) return;
    navigate(route, { replace: true, state: { run, queue: planQueue(route.deckId, route.mode, route.group) } });
  }, [route, queue]);

  const deck = 'deckId' in route ? decks.find((d) => d.id === route.deckId) : undefined;
  const lessonIndex = route.name === 'lesson' ? allLessons.findIndex((l) => l.id === route.lessonId) : -1;
  /** The lesson to complete before this one opens; none while dev tools unlock everything. */
  const lockOf = (lesson: Lesson) => (unlockAll ? undefined : lockedBy(lesson, lessons, allLessons));
  const lockedLesson = lessonIndex >= 0 ? lockOf(allLessons[lessonIndex]) : undefined;

  // The tab's title names the screen, for the history menu and bookmarks.
  const appName = ui('app.name').text.trim();
  const screenTitle =
    route.name === 'lesson'
      ? allLessons[lessonIndex]?.title
      : route.name === 'reference'
        ? 'Reference'
        : route.name === 'legacy'
          ? 'Flashcards'
          : deck?.title;
  useEffect(() => {
    document.title = screenTitle ? `${screenTitle} · ${appName}` : appName;
  }, [screenTitle, appName]);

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

  const home = route.name === 'lessons' || route.name === 'reference';
  return (
    <RouterProvider router={router}>
      <div className="app">
        <header className="top">
          <Link to={{ name: 'lessons' }} className="brand" aria-label={appName}>
            <span lang="he" dir="rtl" className="he">
              עִבְרִית
            </span>{' '}
            <span className="brand-text">{appName}</span>
          </Link>
          <nav>
            {!home && (
              <button type="button" className="link" onClick={up}>
                ← Back <kbd>Esc</kbd>
              </button>
            )}
            <StreakBadge count={streak} today={practicedToday(saved.streak, today)} />
            <SettingsMenu settings={settings} onChange={updateSettings} voiceName={speakerState.voiceName} noVoice={speakerState.noVoice} />
          </nav>
        </header>

        <main>
          {speakerState.stalled && (
            <p className="notice" role="status" data-testid="speech-stalled">
              Speech isn't responding. The browser accepted the request but your system never started speaking. If other
              apps are silent too, your computer's audio output is stuck; restarting the browser or computer usually fixes it.
            </p>
          )}
          {home && (
            <>
              {/* Above the tabs, so it's seen from Lessons too, where most of the audio is. */}
              {speakerState.noVoice && (
                <div className="notice" role="status" data-testid="no-voice">
                  <Markdown copy={ui('speech.no-voice')} />
                </div>
              )}
              <div className="tabs home-tabs" role="tablist">
                {HOME_TABS.map((t) => (
                  <Link key={t.label} to={t.route} role="tab" aria-selected={route.name === t.route.name} className={`tab ${route.name === t.route.name ? 'on' : ''}`}>
                    {t.label}
                  </Link>
                ))}
              </div>

              {route.name === 'lessons' && (
                <section className="home-section">
                  <CourseOutline
                    sections={sections}
                    done={lessons}
                    practice={practice}
                    upNext={allLessons.find((l) => !lessons[l.id])?.id}
                    lockOf={lockOf}
                  />
                </section>
              )}

              {route.name === 'reference' && <Reference tab={route.tab} />}
            </>
          )}

          {route.name === 'legacy' && (
            <section className="home-section">
              <h2>Flashcards</h2>
              <Markdown copy={ui('home.legacy-note')} className="muted small" />
              <ul className="deck-list">
                {decks.map((d) => {
                  const due = d.cards.filter((c) => isDue(c.id, progress, now)).length;
                  const fresh = d.cards.filter((c) => isNew(c.id, progress)).length;
                  return (
                    <li key={d.id}>
                      <Link to={{ name: 'deck', deckId: d.id, group: null }} className="deck-tile">
                        <span className="deck-title">{d.title}</span>
                        <span className="muted small">{d.subtitle}</span>
                        <span className="deck-counts">
                          <span className={due ? 'due' : ''}>{due} due</span> · {fresh} new · {d.cards.length} cards
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {route.name === 'deck' && deck && (
            <DeckScreen
              deck={deck}
              group={route.group}
              progress={progress}
              newPerSession={settings.newPerSession}
              now={now}
              // A filter on this screen, not a new one: in place of this entry.
              onGroup={(group) => navigate({ ...route, group }, { replace: true })}
              onStart={(mode) => startSession(deck.id, mode, route.group)}
            />
          )}

          {route.name === 'session' && deck && queue && (
            <StudySession
              key={run}
              deck={deck}
              queue={queue}
              mode={route.mode}
              autoPlay={settings.autoPlay}
              onGrade={onGrade}
              onExit={up}
              onRestart={() => navigate(route, { replace: true, state: { run: run + 1, queue: planQueue(deck.id, route.mode, route.group) } })}
            />
          )}

          {route.name === 'lesson' && lessonIndex >= 0 && lockedLesson && (
            <LockedLesson
              lesson={allLessons[lessonIndex]}
              required={lockedLesson}
              rounds={practice[lockedLesson.id]?.rounds ?? 0}
              onOpen={openLesson}
            />
          )}

          {route.name === 'lesson' && lessonIndex >= 0 && !lockedLesson && (
            <LessonScreen
              key={`${route.lessonId}#${run}`}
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
              onExit={up}
              page={route.page}
              onPage={openPage}
            />
          )}

        </main>
        <DevChips />
      </div>
    </RouterProvider>
  );
}
