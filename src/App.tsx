import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { speaker } from './audio/speaker';
import { useSpeaker } from './audio/useSpeaker';
import { cloud } from './cloud/cloud';
import { useCloudStatus } from './cloud/useCloud';
import { CourseOutline } from './components/CourseOutline';
import { DEV_TOOLS, DevChips, skipDayOne, useDayOneSkipped, useSignInSkipped, useUnlockAll } from './components/DevChips';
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
import { slideRound } from './components/reader/ReaderSplit';
import { ReaderTabNews } from './components/reader/ReaderTab';
import { say, sectionTitle } from './components/reader/parts';
import { useReader } from './components/reader/useReader';
import { SectionNav } from './components/SectionNav';
import { SettingsMenu } from './components/Settings';
import { SignInScreen, Splash } from './components/SignInScreen';
import { useScrollTop } from './components/useScrollTop';
import { ui } from './copy/content';
import { Markdown } from './copy/Markdown';
import { isTypingTarget } from './components/keys';
import { StreakBadge } from './components/Streak';
import { StreakPage } from './components/StreakPage';
import { entryState, goBack, Link, RouterProvider, useGoingBack, useRouter, whenSettled } from './router/router';
import { resolveRoute, routePath, type Known, type Route } from './router/routes';
import { courseLetters, vowels } from './data/alphabet';
import { BIBLE_BOOKS } from './data/bibleBooks';
import { partsOf, sectionsOf } from './data/bibleSections';
import { LOOK_ALIKES, course } from './data/course';
import { ONBOARDING } from './data/onboarding';
import { addReads, isPrepared, READER_ID, READER_REQUIRES, readerSessionId, readerVerses, sectionBySlug, sectionSlug, type BibleBook } from './engine/bibleReader';
import { isReaderDotOff, turnOffReaderDot } from './engine/readerNews';
import { hasNewWord, loadNewWord, saveNewWord } from './engine/vocabNews';
import { buildCourse, chooseSection, lessonPageCount, lessonsIn, lockedBy, nextLesson, nextPractice, unlockedPractices, type Lesson } from './engine/lessons';
import { addReading, type Reading } from './engine/words';
import { readingTogether } from './engine/phraseReading';
import { loadSectionChoices, loadState, saveSectionChoices, saveState, type Settings, type VocabProgress } from './engine/storage';
import { dayCounts, MAX_SESSION_MS, newSessionId, type Session, type SessionKind } from './engine/sessions';
import { dayKey, deriveStreak, streakEvent, type StreakChange } from './engine/streak';
import { mergeRemote } from './engine/sync';
import type { SessionDetails } from './components/LessonScreen';
import { VocabNextCard, WhatsNext, type RenderWhatsNext } from './components/WhatsNext';
import { practicedOn, reviewCard, whatsNext, type VocabNext } from './engine/whatsNext';

/** The Vocab tab and the verse of the day (src/vocab/), loaded on their own the first time they're opened. */
const loadVocab = () => import('./vocab/VocabApp');
const VocabApp = lazy(loadVocab);
/** What there is to do in Vocab, for What's next at the end of a lesson or practice. */
const loadVocabNext = () => import('./vocab/next');
/** The verse of the day's card on Home, which opens it (at /vocab/verse). */
const loadVerseCard = () => import('./vocab/VerseCard');
/**
 * How long a signed-in account gets to load its synced state before day 1 is
 * decided from this device's alone. Long enough that an account that did day 1
 * elsewhere doesn't see it flash up; short enough that a slow or dropped
 * connection doesn't hold the splash for good.
 */
const DAY_ONE_SYNC_WAIT_MS = 5000;

/**
 * Vocab's code failed to load (offline, say, before it was ever cached). Without
 * this the whole app would go blank, which day 1's takeover, with nowhere else to
 * go, would make for good: so it says so, and the takeover gives up for this visit.
 * `quiet` shows nothing instead, for a part of a screen that can do without it.
 */
class VocabFailed extends Component<{ onError?: () => void; quiet?: boolean; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.quiet) return null;
    return (
      <div className="notice" role="status" data-testid="vocab-failed">
        <Markdown copy={ui('vocab.failed')} />
      </div>
    );
  }
}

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
    return { lessonPages: (id) => lessonPages.get(id), bible: biblePlace };
  }, [allLessons]);
  const router = useRouter(known, slideRound);
  const { route, navigate, up } = router;
  // Up a level from a screen's own Home button. Not `up` itself: a click handler
  // would pass it the click event, which it would take for the screen to go to.
  const exit = useCallback(() => up(), [up]);
  /** From a round of the Bible reader to its section's page, wherever the round was opened from: in place of the round, so Back doesn't start it again. */
  const closeRound = (section: Route) => (entryState().from === routePath(section) ? up(section) : navigate(section, { replace: true }));
  /** To another of Vocab's screens, by its path (/vocab/review). */
  const goVocab = useCallback((to: string) => navigate({ name: 'vocab', screen: to.replace(/^\/vocab\/?/, '') }), [navigate]);
  const [vocabNext, setVocabNext] = useState<((vocab: VocabProgress, lessons: Record<string, unknown>) => VocabNext) | null>(null);
  useEffect(() => void loadVocabNext().then((m) => setVocabNext(() => m.savedVocabNext)), []);
  /** Whether Vocab has the top bar held back, for the verse of the day's full screen. */
  const [barHeld, setBarHeld] = useState(false);
  /** Whether this learner has done day 1's verse, here or on another device. Until then it takes over the app, new to it or not: it's the onboarding (below). */
  const dayOneDone = saved.vocab.verseDays['1'] !== undefined;
  /** Vocab's code wouldn't load, so the takeover is off until the next visit rather than leave a blank screen. */
  const [vocabBroken, setVocabBroken] = useState(false);
  /** Dev tools only: its × was pressed, or the app was opened at another page, so the takeover is off (DevChips.tsx). */
  const dayOneSkipped = useDayOneSkipped();
  const dayOnePending = !dayOneDone && !vocabBroken && !dayOneSkipped;
  /** Whether Vocab's code is in (or won't load), so day 1 can open the moment the splash is done. */
  const [vocabLoaded, setVocabLoaded] = useState(false);
  /**
   * The verse's card on Home, once its code is in; Home does without it if it won't load. Not `lazy`, which
   * takes a moment to show even what's already loaded, and the card would push the rest of Home down as it came in.
   */
  const [VerseCard, setVerseCard] = useState<Awaited<ReturnType<typeof loadVerseCard>>['default'] | null>(null);
  // Loaded while the splash is up, so what opens after it is there at once: day 1, or Home with the verse on it.
  useEffect(() => {
    if (dayOnePending) {
      const loaded = () => setVocabLoaded(true);
      loadVocab().then(loaded, loaded);
    } else loadVerseCard().then((m) => setVerseCard(() => m.default), () => {});
  }, [dayOnePending]);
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
  /** Vocab's words and verse days change with the rest of the saved progress. */
  const setVocab = useCallback((update: (vocab: VocabProgress) => VocabProgress) => setSaved((s) => ({ ...s, vocab: update(s.vocab) })), []);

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
  // By the screen that's showing, not the address: a round's panel sliding out shows the page under it a moment after the address is its.
  useScrollTop(`${routePath(route)}#${run}`, () => router.savedScroll ?? (route.name === 'lessons' ? homeScroll.current : 0));

  useEffect(() => {
    if (cloud.ownsDevice()) saveState(saved);
    cloud.schedulePush();
  }, [saved]);
  useEffect(() => {
    void cloud.start({
      getLocal: () => savedRef.current,
      applyRemote: (remote) => setSaved((s) => mergeRemote(s, remote)),
      replaceLocal: (state) => {
        // At once, as the cloud reads it straight after (and before the next render).
        savedRef.current = state;
        setSaved(state);
      },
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
    // Day 1's verse comes first where it takes over, and its What's next leads into this lesson instead.
    if (dayOnePending) return;
    // In place of the address it opened on, so Back doesn't land somewhere that sends it here again.
    if (openedAtHome) navigate({ name: 'lesson', lessonId: ONBOARDING.lessonId, page: 1 }, { replace: true });
  };
  // Signed in (or no cloud sync): open the lesson. After signing in, wait for the
  // synced state first: an account that already went through onboarding skips it.
  // Skipped sign-in (dev tools only): as with no cloud sync, once the check finds
  // nobody signed in. If it finds someone, wait for their synced state as usual.
  const skippedSignedOut = signInSkipped && cloudStatus.state === 'signed-out';
  // Nor if it can't be loaded: that's no sign they're new.
  const accountLoading = cloudStatus.state === 'connecting' || cloudStatus.state === 'unreachable';
  const readyToOnboard = cloudStatus.state === 'off' || skippedSignedOut || (signedIn && !accountLoading);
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
  // screen doesn't flash past, and says so if the state can't be loaded.
  // In dev tools builds (npm run dev, PR previews) it can be skipped; see DevChips.tsx.
  // Day 1 not done on this device holds it too, for a while: the account may have done it elsewhere.
  // Not past the account turning out unreachable, though: then day 1 is decided from this device, and can be done offline.
  const uid = signedIn ? cloudStatus.user.uid : null;
  /** The account the wait ended for, until it signs out: the next to sign in gets a wait of its own. */
  const [waitedFor, setWaitedFor] = useState<string | null>(null);
  const syncWaitOver = uid !== null && waitedFor === uid;
  useEffect(() => {
    if (uid === null) return setWaitedFor(null);
    if (!dayOnePending || !accountLoading) return;
    if (cloudStatus.state === 'unreachable') return setWaitedFor(uid);
    const timer = setTimeout(() => setWaitedFor(uid), DAY_ONE_SYNC_WAIT_MS);
    return () => clearTimeout(timer);
  }, [uid, dayOnePending, accountLoading, cloudStatus.state]);
  const loadingSignIn = (onboardingPending || (dayOnePending && !syncWaitOver)) && accountLoading;
  const showSignIn = !signInSkipped && (cloudStatus.state === 'loading' || cloudStatus.state === 'signed-out' || loadingSignIn);

  // ---------- Day 1's takeover ----------
  // Until day 1's verse is done, it's the only screen: whatever address was
  // opened, or is opened after, goes to it, and it has no ×, and Esc does nothing.
  // Not before the account's synced state is in, as above (or has taken too long).
  // In dev tools builds it has its × and Esc, which turn the takeover off, and an
  // address other than Home that the app was opened at stays: see DevChips.tsx.
  const takeover = dayOnePending && !showSignIn && (readyToOnboard || (signedIn && syncWaitOver));
  const onDayOne = route.name === 'vocab' && route.screen === 'verse';
  /** Dev tools only: a day of the verse opened by its number (/vocab/verse/2), to check it, gets past the takeover. */
  const checkingDay = DEV_TOOLS && route.name === 'vocab' && /^verse\/\d+$/.test(route.screen);
  /** The streak email's link to Settings (/settings): they can turn the emails off first. The verse comes once it's closed. */
  const inSettings = !!router.state.settings;
  // Not while a Back is on its way, which would drop it: once that has landed, from there.
  const goingBack = useGoingBack();
  useEffect(() => {
    if (takeover && !onDayOne && !checkingDay && !inSettings && !goingBack) navigate({ name: 'vocab', screen: 'verse' }, { replace: true });
  }, [takeover, onDayOne, checkingDay, inSettings, goingBack]);
  /** "Not you?" under day 1's Start: the account it's signed in to, and a way to switch. */
  const email = signedIn ? (cloudStatus.user.email ?? cloudStatus.user.name) : null;
  const takeoverProps = useMemo(
    () => (takeover ? { account: email ? { email, onSwitch: () => cloud.switchAccount() } : undefined } : undefined),
    [takeover, email],
  );
  /** Dev tools only: out of day 1's verse without doing it, and the takeover is off. */
  const leaveDayOne = useCallback(() => {
    skipDayOne();
    up();
  }, [up]);
  const vocabFailed = useCallback(() => {
    setVocabBroken(true);
    // Off the screen that wouldn't load, if the takeover brought them there.
    if (dayOnePending) navigate({ name: 'home' }, { replace: true });
  }, [dayOnePending, navigate]);

  // Esc = up a level, from anywhere but the sign-in screen, which covers the screen it would leave, and day 1's takeover
  // (which it gets out of in dev tools builds, like the verse's ×).
  const escapes = !showSignIn && (!takeover || (DEV_TOOLS && onDayOne));
  useEffect(() => {
    if (!escapes) return;
    const onKey = (e: KeyboardEvent) => {
      // With a dialog open (a word's card, in Vocab), Esc only closes it, which the dialog does itself.
      if (e.key === 'Escape' && !isTypingTarget(e.target) && !document.querySelector('dialog[open]')) (takeover ? leaveDayOne : up)();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [up, leaveDayOne, escapes, takeover]);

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
  // Vocab wears one from when a word is collected until its tab, where the word is, is opened.
  const onVocabTab = route.name === 'vocab' && !route.screen;
  const [newWord, setNewWord] = useState(loadNewWord);
  useEffect(() => saveNewWord(newWord), [newWord]);
  useEffect(() => {
    if (onVocabTab) setNewWord(null);
  }, [onVocabTab]);

  /** The end of a lesson, a round, or something in Vocab: what to do next. */
  const renderWhatsNext: RenderWhatsNext = ({ vocab = vocabNext?.(saved.vocab, lessons), onRead, ...end }) => (
    <WhatsNext
      items={whatsNext({ all: allLessons, completed: lessons, rounds: roundsOf, lockOf, just: end.just, vocab, reader: readerOpen && !!reader.nextIn(reader.current), practiced: practicedOn(saved.sessions, dayKey(Date.now())) })}
      sections={sections}
      done={lessons}
      rounds={practice}
      reader={<ReaderNext reader={reader} book={reader.current} label={say(onRead ? 'next.keep-reading' : 'reader.title')} go={`${say(onRead ? 'next.go-round' : 'reader.read-this')} →`} testId="next-reader" onOpen={onRead} />}
      {...end}
    />
  );

  // Vocab's words ready for review, at the top of Home after the verse of the day.
  const review = route.name === 'home' ? reviewCard(vocabNext?.(saved.vocab, lessons)) : undefined;

  // The tab's title names the screen, for the history menu and bookmarks.
  const appName = ui('app.name').text.trim();
  const alpha = ui('app.alpha').text.trim();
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

  /**
   * On its way to day 1: nothing of the screen it's leaving shows, nor the app's top bar while Vocab loads.
   * The splash stays up, the same one the sign-in was checked under, so nothing flashes between it and the verse.
   */
  const openingDayOne = takeover && !checkingDay && !inSettings && (!onDayOne || !vocabLoaded);
  if (showSignIn || openingDayOne) {
    return (
      <>
        <SignInScreen
          opening={openingDayOne}
          checking={cloudStatus.state === 'loading' || cloudStatus.state === 'connecting'}
          unreachable={cloudStatus.state === 'unreachable'}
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
        {/* Held back, it's out of sight, so out of Tab's way and a screen reader's too. */}
        <header className="top" data-held={(route.name === 'vocab' && barHeld) || undefined} inert={route.name === 'vocab' && barHeld}>
          <Link to={{ name: 'home' }} up className="brand" aria-label={`${appName} ${alpha}`}>
            <span lang="he" dir="rtl" className="he">
              עִבְרִית
            </span>{' '}
            <span className="brand-text">{appName}</span>
            <span className="alpha-label">{alpha}</span>
          </Link>
          <SectionNav
            route={route}
            practice={practices.length > 0}
            newWord={!onVocabTab && hasNewWord(saved.vocab, newWord)}
            practiceNews={readerOpen && !dotOff && !inPractice ? <ReaderTabNews page={routePath(route)} /> : undefined}
          />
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
                  <VocabFailed quiet>
                    <VerseCard vocab={saved.vocab} />
                  </VocabFailed>
                )
              }
              review={review && <VocabNextCard card={review} label={ui('title.vocab').text.trim()} testId="home-review" />}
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
              slug={bible.section!}
              part={bible.part}
              reader={reader}
              record={practice[READER_ID]}
              lesson={allLessons.find((l) => l.id === READER_REQUIRES)!}
              together={together}
              streak={streak}
              onRound={finishReaderRound}
              // In place of the round just read, so Back goes to where reading started.
              onNext={(to) => navigate(to, { replace: true, state: { run: run + 1 } })}
              whatsNext={renderWhatsNext}
              onExit={exit}
              onClose={() => closeRound({ ...bible, read: undefined })}
            />
          )}

          {/* Behind day 1's night as it falls, in place of the empty screen under it. */}
          {takeover && onDayOne && (
            <div className="day-one-splash" aria-hidden="true">
              <Splash />
            </div>
          )}
          {route.name === 'vocab' && (
            <VocabFailed onError={vocabFailed}>
              <Suspense>
                <VocabApp vocab={saved.vocab} setVocab={setVocab} onCollected={setNewWord} screen={route.screen} visit={router.state.key ?? ''} go={goVocab} settings={settings} lessons={lessons} onHeld={setBarHeld} onExit={takeover && onDayOne ? leaveDayOne : exit} record={(kind, what) => recordSession(what, kind)} streak={streak} whatsNext={renderWhatsNext} takeover={onDayOne ? takeoverProps : undefined} />
              </Suspense>
            </VocabFailed>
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
