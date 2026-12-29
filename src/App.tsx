import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speaker } from './audio/speaker';
import { useSpeaker } from './audio/useSpeaker';
import { cloud } from './cloud/cloud';
import { useCloudStatus } from './cloud/useCloud';
import { CourseOutline } from './components/CourseOutline';
import { DevChips, useSignInSkipped, useUnlockAll } from './components/DevChips';
import { Home } from './components/Home';
import { LessonScreen } from './components/LessonScreen';
import { LockedLesson } from './components/LockedLesson';
import { PracticeScreen } from './components/PracticeScreen';
import { ReaderBooks } from './components/reader/ReaderBooks';
import { ReaderCard } from './components/reader/ReaderCard';
import { ReaderMap } from './components/reader/ReaderMap';
import { ReaderNext } from './components/reader/ReaderNext';
import { ReaderNotOpen, ReaderRound } from './components/reader/ReaderRound';
import { ReaderSection } from './components/reader/ReaderSection';
import { ReaderTabNews } from './components/reader/ReaderTab';
import { say, sectionTitle } from './components/reader/parts';
import { useReader } from './components/reader/useReader';
import { SectionNav } from './components/SectionNav';
import { SettingsMenu } from './components/Settings';
import { SignInScreen } from './components/SignInScreen';
import { useScrollTop } from './components/useScrollTop';
import { ui } from './copy/content';
import { Markdown } from './copy/Markdown';
import { isTypingTarget } from './components/keys';
import { StreakBadge } from './components/Streak';
import { StreakPage } from './components/StreakPage';
import { entryState, goBack, Link, RouterProvider, useRouter, whenSettled } from './router/router';
import { resolveRoute, routePath, type Known, type Route } from './router/routes';
import { courseLetters, vowels } from './data/alphabet';
import { BIBLE_BOOKS } from './data/bibleBooks';
import { partsOf, sectionsOf } from './data/bibleSections';
import { LOOK_ALIKES, course } from './data/course';
import { ONBOARDING } from './data/onboarding';
import { addReads, isPrepared, READER_ID, READER_REQUIRES, readerSessionId, readerVerses, sectionBySlug, sectionSlug, type BibleBook } from './engine/bibleReader';
import { isReaderDotOff, turnOffReaderDot } from './engine/readerNews';
import { buildCourse, chooseSection, lessonPageCount, lessonsIn, lockedBy, nextLesson, nextPractice, unlockedPractices, type Lesson } from './engine/lessons';
import { addReading, type Reading } from './engine/words';
import { readingTogether } from './engine/phraseReading';
import { loadSectionChoices, loadState, saveSectionChoices, saveState, type Settings } from './engine/storage';
import { dayCounts, MAX_SESSION_MS, newSessionId, type Session, type SessionKind } from './engine/sessions';
import { dayKey, deriveStreak, streakEvent, type StreakChange } from './engine/streak';
import { mergeRemote } from './engine/sync';
import type { SessionDetails } from './components/LessonScreen';
import { WhatsNext, type RenderWhatsNext } from './components/WhatsNext';
import { whatsNext, type VocabNext } from './engine/whatsNext';

// The Vocab tab (src/vocab/), in `npm run dev` and the PR previews
// only until it launches. Written out here rather than imported (DEV_TOOLS
// in DevChips.tsx), so the build can see it's false in production and leave
// Vocab out of the bundle altogether, as main.tsx does for the lesson review.
const VocabApp =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? lazy(() => import('./vocab/VocabApp')) : null;
/** What there is to do in Vocab, for What's next at the end of a lesson or practice. */
const loadVocabNext =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? () => import('./vocab/next') : null;
/** The verse of the day's card on Home, which opens it (at /vocab/verse). In the same builds only. */
const VerseCard =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? lazy(() => import('./vocab/VerseCard')) : null;

/** What a book of the reader has at a place in it: a part, or the section a verse is in (Known.bible). */
function biblePlace(bookId: string, place?: string): { part?: number; section?: string } | undefined {
  const book = BIBLE_BOOKS.find((b) => b.id === bookId && b.open);
  if (!book || place === undefined) return book && {};
  // A book that isn't divided into parts is one part, which has no address.
  const parts = partsOf(book.id);
  const part = /^part-(\d+)$/.exec(place);
  if (part) return parts.length > 1 && parts[Number(part[1]) - 1] ? { part: Number(part[1]) } : undefined;
  const section = sectionBySlug(book, sectionsOf(book.id), place);
  if (!section) return undefined;
  const at = parts.length > 1 ? parts.findIndex((p) => p.sections.includes(section)) + 1 : 0;
  return { section: sectionSlug(book, section), ...(at > 0 && { part: at }) };
}

export function App() {
  const sections = useMemo(() => buildCourse(course, courseLetters, vowels), []);
  const allLessons = useMemo(() => lessonsIn(sections), [sections]);
  const [saved, setSaved] = useState(loadState);
  const [sectionChoices, setSectionChoices] = useState(loadSectionChoices);
  useEffect(() => saveSectionChoices(sectionChoices), [sectionChoices]);
  const known = useMemo<Known>(() => {
    const lessonPages = new Map(allLessons.map((l) => [l.id, lessonPageCount(l)]));
    return { lessonPages: (id) => lessonPages.get(id), vocab: !!VocabApp, bible: biblePlace };
  }, [allLessons]);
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
  const { settings, lessons, practice } = saved;
  // Dev tools only: every lesson open, for testing.
  const unlockAll = useUnlockAll();
  const signInSkipped = useSignInSkipped();
  // Bumped at local midnight and on coming back to the tab, so "today" (the streak) is redrawn.
  const [, setClock] = useState(0);
  const now = Date.now();
  const today = dayKey(now);
  const days = useMemo(() => dayCounts(saved.sessions), [saved.sessions]);
  const streak = useMemo(() => deriveStreak(days, today), [days, today]);
  // What the reading practices and the Bible reader have read between them: their verses, words and letters read are shared.
  const together = useMemo(() => {
    const read = readingTogether(allLessons, practice);
    const own = practice[READER_ID]?.reading;
    return { verses: read.verses + readerVerses(saved.reader), words: read.words + (own?.words ?? 0), letters: read.letters + (own?.letters ?? 0) };
  }, [allLessons, practice, saved.reader]);
  const reader = useReader(allLessons, saved);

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

  /** A round of the Bible reader is over: count a read of each of its verses, and its reading, and log it. Returns how it changed the streak. */
  const finishReaderRound = (book: BibleBook, verses: number[], reading: Reading): StreakChange => {
    setSaved((s) => {
      const before = s.practice[READER_ID];
      const record = { rounds: (before?.rounds ?? 0) + 1, missed: [], updatedAt: Date.now(), reading: addReading(before?.reading, reading) };
      return { ...s, reader: addReads(s.reader, book, verses), practice: { ...s.practice, [READER_ID]: record } };
    });
    return recordSession(readerSessionId(book), 'round', { durationMs: reading.ms, words: reading.words });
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
      const here = resolveRoute(window.location.pathname, known);
      if (here.name !== 'lesson' || here.lessonId !== lessonId || here.page === page) return;
      const to: Route = { ...here, page };
      const current = entryState();
      if (current.from === routePath(to)) goBack();
      else navigate(to, { state: { run, origin: current.origin ?? current.from, depth: (current.depth ?? 0) + 1 } });
    });
  };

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

  // The Bible reader opens once the last reading practice is complete.
  const readerOpen = unlockAll || !!lessons[READER_REQUIRES];
  const bible = route.name === 'bible' ? route : null;
  const bibleBook = bible?.book === undefined ? undefined : BIBLE_BOOKS.find((b) => b.id === bible.book);
  const bibleAt = bibleBook && bible?.section !== undefined ? sectionBySlug(bibleBook, sectionsOf(bibleBook.id), bible.section) : undefined;
  // Practice wears a dot while the reader is new, until Practice, or the reader itself, is opened.
  const inPractice = route.name === 'practice' || route.name === 'bible';
  const [dotOff, setDotOff] = useState(isReaderDotOff);
  useEffect(() => {
    if (dotOff || !readerOpen || !inPractice) return;
    turnOffReaderDot();
    setDotOff(true);
  }, [dotOff, readerOpen, inPractice]);

  /** The end of a lesson, a round, or something in Vocab: what to do next. */
  const renderWhatsNext: RenderWhatsNext = ({ just, vocab = vocabNext?.(lessons), ...end }) => (
    <WhatsNext
      items={whatsNext({ all: allLessons, completed: lessons, rounds: roundsOf, lockOf, just, vocab, reader: readerOpen && !!reader.nextIn(reader.current) })}
      sections={sections}
      done={lessons}
      rounds={practice}
      reader={<ReaderNext reader={reader} book={reader.current} label={ui('reader.title').text.trim()} go={`${ui('reader.read-this').text.trim()} →`} testId="next-reader" />}
      {...end}
    />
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
          : route.name === 'bible'
          ? bibleBook && bibleAt
            ? `${sectionTitle(bibleAt)} · ${bibleBook.name}`
            : bibleBook && bible?.part
            ? `${say('reader.part', { n: bible.part })} · ${bibleBook.name}`
            : (bibleBook?.name ?? ui('reader.title').text.trim())
          : route.name === 'vocab'
          ? ui('title.vocab').text.trim()
          : route.name === 'streak'
          ? ui('title.streak').text.trim()
          : undefined;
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

  const home = route.name === 'home' || route.name === 'lessons' || route.name === 'vocab' || route.name === 'practice';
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
          <SectionNav route={route} vocab={!!VocabApp} practice={practices.length > 0} practiceNews={readerOpen && !dotOff && !inPractice ? <ReaderTabNews page={routePath(route)} /> : undefined} />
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
          {home && speakerState.noVoice && (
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
              reader={readerOpen ? <ReaderCard reader={reader} /> : undefined}
            />
          )}

          {bible && !readerOpen && <ReaderNotOpen />}
          {bible && readerOpen && !bibleBook && <ReaderBooks reader={reader} />}
          {bible && readerOpen && bibleBook && !bibleAt && <ReaderMap key={routePath(bible)} book={bibleBook} part={bible.part} reader={reader} />}
          {bible?.section !== undefined && readerOpen && bibleBook && bibleAt && (!bible.read || !isPrepared(bibleBook, bibleAt, reader.bank)) && (
            <ReaderSection key={routePath(bible)} book={bibleBook} section={bibleAt} slug={bible.section} part={bible.part} reader={reader} />
          )}
          {bible?.read && readerOpen && bibleBook && bibleAt && isPrepared(bibleBook, bibleAt, reader.bank) && (
            <ReaderRound
              key={`${routePath(bible)}#${run}`}
              book={bibleBook}
              section={bibleAt}
              reader={reader}
              record={practice[READER_ID]}
              lesson={allLessons.find((l) => l.id === READER_REQUIRES)!}
              together={together}
              streak={streak}
              onRound={finishReaderRound}
              // In place of the round just read, so Back goes to where reading started.
              onNext={(to) => navigate(to, { replace: true, state: { run: run + 1 } })}
              onExit={exit}
            />
          )}

          {route.name === 'vocab' && VocabApp && (
            <Suspense>
              <VocabApp screen={route.screen} visit={router.state.key ?? ''} go={goVocab} settings={settings} lessons={lessons} onHeld={setBarHeld} onExit={exit} record={(kind, what) => recordSession(what, kind)} streak={streak} whatsNext={renderWhatsNext} />
            </Suspense>
          )}

          {route.name === 'streak' && <StreakPage days={days} today={today} />}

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
