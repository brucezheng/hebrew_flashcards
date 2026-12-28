import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { speaker } from './audio/speaker';
import { useSpeaker } from './audio/useSpeaker';
import { cloud } from './cloud/cloud';
import { useCloudStatus } from './cloud/useCloud';
import { cardsInGroup, DeckScreen } from './components/DeckScreen';
import { CourseOutline } from './components/CourseOutline';
import { DevChips, useSignInSkipped, useUnlockAll } from './components/DevChips';
import { Home } from './components/Home';
import { LessonScreen } from './components/LessonScreen';
import { LockedLesson } from './components/LockedLesson';
import { PracticeScreen } from './components/PracticeScreen';
import { Reference } from './components/Reference';
import { SectionNav } from './components/SectionNav';
import { SettingsMenu } from './components/Settings';
import { SignInScreen } from './components/SignInScreen';
import { useScrollTop } from './components/useScrollTop';
import { ui } from './copy/content';
import { Markdown } from './copy/Markdown';
import { isTypingTarget, StudySession, type StudyMode } from './components/StudySession';
import { StreakBadge } from './components/Streak';
import { StreakPage } from './components/StreakPage';
import { entryState, goBack, Link, RouterProvider, useRouter, whenSettled } from './router/router';
import { resolveRoute, routePath, type Known, type Route } from './router/routes';
import { content } from './data';
import { courseLetters, vowels } from './data/alphabet';
import { LOOK_ALIKES, course } from './data/course';
import { ONBOARDING } from './data/onboarding';
import { buildDecks } from './engine/decks';
import { buildCourse, chooseSection, lessonPageCount, lessonsIn, lockedBy, nextLesson, nextPractice, unlockedPractices, type Lesson } from './engine/lessons';
import { addReading, type Reading } from './engine/words';
import { readingTogether } from './engine/phraseReading';
import { isDue, isNew, planSession, schedule, shuffle, type Grade } from './engine/srs';
import { loadSectionChoices, loadState, saveSectionChoices, saveState, type Settings } from './engine/storage';
import { dayCounts, MAX_SESSION_MS, newSessionId, type Session, type SessionKind } from './engine/sessions';
import { dayKey, deriveStreak, streakEvent, type StreakChange } from './engine/streak';
import { mergeRemote } from './engine/sync';
import type { SessionDetails } from './components/LessonScreen';
import { WhatsNext, type RenderWhatsNext } from './components/WhatsNext';
import { whatsNext, type VocabNext } from './engine/whatsNext';

// The Vocab tab (src/prototypes/vocab/), in `npm run dev` and the PR previews
// only while it's a prototype. Written out here rather than imported (DEV_TOOLS
// in DevChips.tsx), so the build can see it's false in production and leave
// Vocab out of the bundle altogether, as main.tsx does for the lesson review.
const VocabApp =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? lazy(() => import('./prototypes/vocab/VocabApp')) : null;
/** What there is to do in Vocab, for What's next at the end of a lesson or practice. */
const loadVocabNext =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? () => import('./prototypes/vocab/next') : null;
/** The verse of the day's card on Home, which opens it (at /vocab/verse). In the same builds only. */
const VerseCard =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? lazy(() => import('./prototypes/vocab/VerseCard')) : null;

export function App() {
  const decks = useMemo(() => buildDecks(content), []);
  const sections = useMemo(() => buildCourse(course, courseLetters, vowels), []);
  const allLessons = useMemo(() => lessonsIn(sections), [sections]);
  const [saved, setSaved] = useState(loadState);
  const [sectionChoices, setSectionChoices] = useState(loadSectionChoices);
  useEffect(() => saveSectionChoices(sectionChoices), [sectionChoices]);
  const known = useMemo<Known>(() => {
    const lessonPages = new Map(allLessons.map((l) => [l.id, lessonPageCount(l)]));
    const deckGroups = new Map(decks.map((d) => [d.id, d.groups.map((g) => g.key)]));
    return { lessonPages: (id) => lessonPages.get(id), deckGroups: (id) => deckGroups.get(id), vocab: !!VocabApp };
  }, [allLessons, decks]);
  const router = useRouter(known);
  const { route, navigate, up } = router;
  // Up a level from a screen's own Home button. Not `up` itself: a click handler
  // would pass it the click event, which it would take for the screen to go to.
  const exit = useCallback(() => up(), [up]);
  /** To another of Vocab's screens, by its path (/vocab/review). */
  const goVocab = useCallback((to: string) => navigate({ name: 'vocab', screen: to.replace(/^\/vocab\/?/, '') }), [navigate]);
  const [vocabNext, setVocabNext] = useState<((lessons: Record<string, unknown>) => VocabNext) | null>(null);
  useEffect(() => void loadVocabNext?.().then((m) => setVocabNext(() => m.savedVocabNext)), []);
  /** Whether Vocab has the top bar held back, for the verse of the day's full screen. */
  const [barHeld, setBarHeld] = useState(false);
  const run = router.state.run ?? 0;
  const speakerState = useSpeaker();
  const cloudStatus = useCloudStatus();
  const signedIn = 'user' in cloudStatus;
  const { progress, settings, lessons, practice } = saved;
  // Dev tools only: every lesson open, for testing.
  const unlockAll = useUnlockAll();
  const signInSkipped = useSignInSkipped();
  // Bumped at local midnight and on coming back to the tab, so "today" (the streak, cards due) is redrawn.
  const [, setClock] = useState(0);
  const now = Date.now();
  const today = dayKey(now);
  const days = useMemo(() => dayCounts(saved.sessions), [saved.sessions]);
  const streak = useMemo(() => deriveStreak(days, today), [days, today]);
  // What the reading practices have read between them: their verses, words and letters read are shared.
  const together = useMemo(() => readingTogether(allLessons, practice), [allLessons, practice]);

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
  useScrollTop(`${window.location.pathname}#${run}`, () => router.savedScroll ?? (route.name === 'lessons' ? homeScroll.current : 0));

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
  // ---------- Onboarding: sign in (screen 1), then straight into the first lesson ----------
  const onboardingPending = (saved.onboarding?.version ?? 0) < ONBOARDING.version;
  // Opened at any other address than Home (a link to a lesson, say), that's
  // what was asked for, so it stays after the sign-in screen instead of the first lesson.
  const [openedAtHome] = useState(() => route.name === 'home');
  const startOnboarding = () => {
    setSaved((s) => ({ ...s, onboarding: { version: ONBOARDING.version, at: Date.now() } }));
    // In place of the address it opened on, so Back doesn't land somewhere that sends it here again.
    if (openedAtHome) navigate({ name: 'lesson', lessonId: ONBOARDING.lessonId, page: 1 }, { replace: true });
  };
  // Signed in (or no cloud sync): open the lesson. After signing in, wait for the
  // synced state first: an account that already went through onboarding skips it.
  // Skipped sign-in (dev tools only): as with no cloud sync, once the check finds
  // nobody signed in. If it finds someone, wait for their synced state as usual.
  const skippedSignedOut = signInSkipped && cloudStatus.state === 'signed-out';
  const readyToOnboard = cloudStatus.state === 'off' || skippedSignedOut || (signedIn && cloudStatus.state !== 'connecting');
  useEffect(() => {
    if (!onboardingPending || !readyToOnboard) return;
    // A tick later, so state merged from the cloud in the same update has landed.
    const timer = setTimeout(() => {
      if ((savedRef.current.onboarding?.version ?? 0) < ONBOARDING.version) startOnboarding();
    }, 0);
    return () => clearTimeout(timer);
  }, [onboardingPending, readyToOnboard]);

  // The sign-in screen: nothing else shows until someone signs in (when cloud
  // sync is set up; without it there's nothing to sign in to). It covers
  // whatever address was opened, which stays, so signing in (or skipping it)
  // shows the screen that was asked for. While the existing
  // sign-in is checked, it shows only the brand. While a new sign-in is loading
  // its synced state during onboarding, it stays up (as a splash) so the home
  // screen doesn't flash past.
  // In dev tools builds (npm run dev, PR previews) it can be skipped; see DevChips.tsx.
  const loadingSignIn = onboardingPending && cloudStatus.state === 'connecting';
  const showSignIn = !signInSkipped && (cloudStatus.state === 'loading' || cloudStatus.state === 'signed-out' || loadingSignIn);

  // Esc = up a level, from anywhere but the sign-in screen, which covers the screen it would leave.
  useEffect(() => {
    if (showSignIn) return;
    const onKey = (e: KeyboardEvent) => {
      // With a dialog open (a word's card, in Vocab), Esc only closes it, which the dialog does itself.
      if (e.key === 'Escape' && !isTypingTarget(e.target) && !document.querySelector('dialog[open]')) up();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [up, showSignIn]);

  const updateSettings = (patch: Partial<Settings>) =>
    setSaved((s) => ({ ...s, settings: { ...s.settings, ...patch }, settingsUpdatedAt: Date.now() }));

  // The first finish is kept; finishing again changes nothing.
  const completeLesson = (lessonId: string) =>
    setSaved((s) => (s.lessons[lessonId] ? s : { ...s, lessons: { ...s.lessons, [lessonId]: { completedAt: Date.now() } } }));

  /**
   * A round of a words lesson is over: count it, add its reading to the totals, and complete the lesson once it has had the rounds it takes.
   */
  const finishRound = (lessonId: string, reading: Reading) =>
    setSaved((s) => {
      const now = Date.now();
      const before = s.practice[lessonId];
      const rounds = (before?.rounds ?? 0) + 1;
      const record = {
        rounds,
        missed: [],
        updatedAt: now,
        reading: addReading(before?.reading, reading),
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
   * A lesson or a round of practice was finished: log it, and today counts
   * toward the streak. Returns how the streak changed just now (null if today
   * already counted). The number to show comes from saved state, so the end
   * screen and the header always agree.
   */
  /** Sessions that added a day or raised the fire, so the header's flame flares for each. */
  const [flares, setFlares] = useState(0);
  const recordSession = (lessonId: string, kind: SessionKind, details: SessionDetails = {}): StreakChange => {
    const at = Date.now();
    const day = dayKey(at);
    const session: Session = { id: newSessionId(), day, at, kind, lessonId };
    if (details.durationMs !== undefined) session.durationMs = Math.min(Math.max(0, Math.round(details.durationMs)), MAX_SESSION_MS);
    if (details.words !== undefined) session.words = details.words;
    const before = savedRef.current.sessions;
    const after = { ...before, [session.id]: session };
    savedRef.current = { ...savedRef.current, sessions: after };
    setSaved((s) => ({ ...s, sessions: { ...s.sessions, [session.id]: session } }));
    const was = deriveStreak(dayCounts(before), day);
    const event = streakEvent(was, deriveStreak(dayCounts(after), day), Object.keys(before).length === 0);
    if (event) setFlares((n) => n + 1);
    return { event, before: was };
  };

  /** Open a lesson. Opening the one that's showing starts it again from its intro. */
  const openLesson = (lessonId: string) => {
    const again = route.name === 'lesson' && route.lessonId === lessonId;
    navigate({ name: 'lesson', lessonId, page: 1 }, { state: { run: again ? run + 1 : 0 } });
  };

  /**
   * The lesson on screen moved to another of its pages. Back to the page this
   * one was opened from goes back in history, so its own Back button and the
   * browser's agree; any other page is a new entry, which counts how far back
   * the lesson's first page is so Esc can go back past them all.
   * Once a Back on its way has landed, so it's measured from where that landed,
   * and only if that's still this lesson: after Esc, a Next pressed on the way
   * home doesn't open the lesson again.
   */
  const openPage = (page: number) => {
    if (route.name !== 'lesson') return;
    const { lessonId } = route;
    whenSettled(() => {
      const here = resolveRoute(window.location.pathname, window.location.search, known);
      if (here.name !== 'lesson' || here.lessonId !== lessonId || here.page === page) return;
      const to: Route = { ...here, page };
      const current = entryState();
      if (current.from === routePath(to)) goBack();
      else navigate(to, { state: { run, origin: current.origin ?? current.from, depth: (current.depth ?? 0) + 1 } });
    });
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

  const deck = 'deckId' in route ? decks.find((d) => d.id === route.deckId) : undefined;
  // The session's cards, as its history entry keeps them, so Back and Forward return to the same session.
  const storedQueue = route.name === 'session' ? router.state.queue : undefined;
  const studyMode = route.name === 'session' ? route.mode : undefined;
  const queue = useMemo(() => {
    // None under the sign-in screen: signing in can change which cards are due, so it's worked out once that's gone.
    if (showSignIn || !storedQueue || !deck) return undefined;
    // Cards the deck no longer has (it changed since) are left out; with none left, it's planned afresh.
    const inDeck = new Set(deck.cards.map((c) => c.id));
    const cards = storedQueue.filter((id) => inDeck.has(id));
    if (cards.length === 0 && storedQueue.length > 0) return undefined;
    if (studyMode !== 'study') return cards;
    // Coming back to a study session (Back, Forward, a reload): the cards already graded are done,
    // and grading them again would push them further out.
    // Once all of them are, it's a new session, planned afresh: there may be new cards
    // past the last one's limit, and "nothing to study" would be wrong.
    const { progress } = savedRef.current;
    const at = Date.now();
    const left = cards.filter((id) => isNew(id, progress) || isDue(id, progress, at));
    return left.length === 0 && cards.length > 0 ? undefined : left;
  }, [showSignIn, storedQueue, deck, studyMode]);
  // A session opened from its address (a reload, a link) has no cards yet: plan them now,
  // or once the sign-in screen is gone, from the progress that came with signing in.
  useLayoutEffect(() => {
    if (showSignIn || route.name !== 'session' || queue) return;
    navigate(route, { replace: true, state: { run, queue: planQueue(route.deckId, route.mode, route.group) } });
  }, [showSignIn, route, queue]);

  // The drill chip last chosen on each deck, so going back into a deck from the list keeps it.
  const lastGroup = useRef(new Map<string, string | null>());
  useEffect(() => {
    if (route.name === 'deck') lastGroup.current.set(route.deckId, route.group);
  }, [route]);
  const lessonIndex = route.name === 'lesson' ? allLessons.findIndex((l) => l.id === route.lessonId) : -1;
  /** The lesson to complete before this one opens; none while dev tools unlock everything. */
  const lockOf = (lesson: Lesson) => (unlockAll ? undefined : lockedBy(lesson, lessons, allLessons));
  const lockedLesson = lessonIndex >= 0 ? lockOf(allLessons[lessonIndex]) : undefined;
  const upNext = nextLesson(allLessons, lessons, lockOf);
  // The practices on the Practice tab; with none, the top bar leaves it out. Dev tools' Unlock all shows every one.
  const roundsOf = (l: Lesson) => practice[l.id]?.rounds ?? 0;
  const homePractice = nextPractice(allLessons, upNext, roundsOf, lockOf);
  // Home's practice counts as unlocked too (it can be what's next before the lesson just before it is done), so the two agree.
  const unlocked = unlockedPractices(allLessons, lessons, roundsOf, lockOf);
  const practices = unlockAll ? allLessons.filter((l) => l.kind === 'words') : allLessons.filter((l) => l === homePractice || unlocked.includes(l));
  const morePractice = allLessons.some((l) => l.kind === 'words' && !practices.includes(l));
  // Home's practice, at the top of Practice; when Home has none, the furthest one unlocked.
  const recommendedPractice = homePractice ?? practices.at(-1);

  /** The end of a lesson, a round, or something in Vocab: what to do next. */
  const renderWhatsNext: RenderWhatsNext = ({ just, vocab = vocabNext?.(lessons), ...end }) => (
    <WhatsNext items={whatsNext({ all: allLessons, completed: lessons, rounds: roundsOf, lockOf, just, vocab })} sections={sections} done={lessons} rounds={practice} {...end} />
  );

  // The tab's title names the screen, for the history menu and bookmarks.
  const appName = ui('app.name').text.trim();
  const screenTitle =
    route.name === 'lesson'
      ? allLessons[lessonIndex]?.title
      : route.name === 'lessons'
        ? ui('nav.lessons').text.trim()
        : route.name === 'practice'
          ? ui('title.practice').text.trim()
          : route.name === 'vocab'
          ? ui('title.vocab').text.trim()
          : route.name === 'reference'
          ? ui('title.reference').text.trim()
          : route.name === 'streak'
          ? ui('title.streak').text.trim()
          : route.name === 'legacy'
            ? ui('title.legacy').text.trim()
            : deck?.title;
  useEffect(() => {
    document.title = screenTitle ? `${screenTitle} · ${appName}` : appName;
  }, [screenTitle, appName]);

  if (showSignIn) {
    return (
      <>
        <SignInScreen
          checking={cloudStatus.state === 'loading' || loadingSignIn}
          error={cloudStatus.state === 'signed-out' ? cloudStatus.error : undefined}
        />
        <DevChips />
      </>
    );
  }

  const home = route.name === 'home' || route.name === 'lessons' || route.name === 'vocab' || route.name === 'practice' || route.name === 'reference';
  return (
    <RouterProvider router={router}>
      <div className={`app${route.name === 'vocab' ? ' vocab' : ''}`}>
        <header className="top" data-held={(route.name === 'vocab' && barHeld) || undefined}>
          <Link to={{ name: 'home' }} up className="brand" aria-label={appName}>
            <span lang="he" dir="rtl" className="he">
              עִבְרִית
            </span>{' '}
            <span className="brand-text">{appName}</span>
          </Link>
          <SectionNav route={route} vocab={!!VocabApp} practice={practices.length > 0} />
          <div className="top-actions">
            <StreakBadge state={streak} flares={flares} />
            <SettingsMenu settings={settings} onChange={updateSettings} voiceName={speakerState.voiceName} noVoice={speakerState.noVoice} />
          </div>
        </header>

        <main>
          {speakerState.stalled && (
            <p className="notice" role="status" data-testid="speech-stalled">
              Speech isn't responding. The browser accepted the request but your system never started speaking. If other
              apps are silent too, your computer's audio output is stuck; restarting the browser or computer usually fixes it.
            </p>
          )}
          {/* On Home, Lessons, Vocab and Practice too, not only Reference, since that's where most of the audio is. */}
          {(home || route.name === 'legacy') && speakerState.noVoice && (
            <div className="notice" role="status" data-testid="no-voice">
              <Markdown copy={ui('speech.no-voice')} />
            </div>
          )}
          {route.name === 'home' && (
            <Home
              sections={sections}
              next={upNext}
              practice={homePractice}
              done={lessons}
              rounds={practice}
              verse={
                VerseCard && (
                  <Suspense>
                    <VerseCard />
                  </Suspense>
                )
              }
            />
          )}

          {route.name === 'lessons' && (
            <section className="home-section">
              <CourseOutline
                sections={sections}
                done={lessons}
                practice={practice}
                upNext={upNext?.id}
                lockOf={lockOf}
                shown={sectionChoices}
                onToggle={(section, shown) => setSectionChoices((c) => chooseSection(c, section, lessons, shown))}
              />
            </section>
          )}

          {route.name === 'practice' && (
            <PracticeScreen
              sections={sections}
              practices={practices}
              recommended={recommendedPractice}
              more={morePractice}
              done={lessons}
              rounds={practice}
              together={together}
            />
          )}

          {route.name === 'vocab' && VocabApp && (
            <Suspense>
              <VocabApp screen={route.screen} go={goVocab} settings={settings} lessons={lessons} onHeld={setBarHeld} onExit={exit} record={(kind, what) => recordSession(what, kind)} streak={streak} whatsNext={renderWhatsNext} />
            </Suspense>
          )}

          {route.name === 'reference' && <Reference tab={route.tab} />}

          {route.name === 'streak' && <StreakPage days={days} today={today} />}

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
                      <Link to={{ name: 'deck', deckId: d.id, group: lastGroup.current.get(d.id) ?? null }} className="deck-tile">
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
              onExit={exit}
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
              together={allLessons[lessonIndex].rounds?.phrases ? together : undefined}
              completed={!!lessons[allLessons[lessonIndex].id]}
              onRound={finishRound}
              onPractice={(kind, details) => recordSession(allLessons[lessonIndex].id, kind, details)}
              streak={streak}
              onOpen={openLesson}
              onExit={exit}
              page={route.page}
              onPage={openPage}
              whatsNext={renderWhatsNext}
            />
          )}

        </main>
        {/* Vocab has its own, with its own chips first. */}
        {route.name !== 'vocab' && <DevChips />}
      </div>
    </RouterProvider>
  );
}
