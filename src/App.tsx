import { useEffect, useMemo, useRef, useState } from 'react';
import { speaker } from './audio/speaker';
import { useSpeaker } from './audio/useSpeaker';
import { cloud } from './cloud/cloud';
import { useCloudStatus } from './cloud/useCloud';
import { cardsInGroup, DeckScreen } from './components/DeckScreen';
import { LessonScreen, LetterList } from './components/LessonScreen';
import { Reference } from './components/Reference';
import { SignInScreen } from './components/SignInScreen';
import { CopyEditToggle } from './copy/editor';
import { isTypingTarget, StudySession, type StudyMode } from './components/StudySession';
import { SyncPanel } from './components/SyncPanel';
import { content } from './data';
import { LOOK_ALIKES, lessonUnits } from './data/lessons';
import { buildDecks } from './engine/decks';
import { buildUnits } from './engine/lessons';
import { isDue, isNew, planSession, schedule, shuffle, type Grade } from './engine/srs';
import { loadSignInSkipped, loadState, saveSignInSkipped, saveState, type Settings } from './engine/storage';
import { mergeRemote } from './engine/sync';

type View =
  | { name: 'home' }
  | { name: 'deck'; deckId: string }
  | { name: 'session'; deckId: string; mode: StudyMode; queue: string[]; run: number }
  | { name: 'lesson'; lessonId: string; run: number }
  | { name: 'reference' };

export function App() {
  const decks = useMemo(() => buildDecks(content), []);
  const units = useMemo(() => buildUnits(lessonUnits, content.letters), []);
  const allLessons = useMemo(() => units.flatMap((u) => u.lessons), [units]);
  const [saved, setSaved] = useState(loadState);
  const [view, setView] = useState<View>({ name: 'home' });
  const [groups, setGroups] = useState<Record<string, string | null>>({});
  const speakerState = useSpeaker();
  const cloudStatus = useCloudStatus();
  const [signInSkipped, setSignInSkipped] = useState(loadSignInSkipped);
  const signedIn = 'user' in cloudStatus;
  const { progress, settings, lessons } = saved;
  const now = Date.now();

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
    speaker.rate = settings.speechRate;
  }, [settings.speechRate]);
  // Signing in undoes "continue without signing in", so signing out shows the sign-in screen again.
  useEffect(() => {
    if (signedIn && signInSkipped) {
      saveSignInSkipped(false);
      setSignInSkipped(false);
    }
  }, [signedIn, signInSkipped]);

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

  if (!signInSkipped && (cloudStatus.state === 'loading' || cloudStatus.state === 'signed-out')) {
    return (
      <>
        <SignInScreen
          checking={cloudStatus.state === 'loading'}
          error={cloudStatus.state === 'signed-out' ? cloudStatus.error : undefined}
          onSkip={() => {
            saveSignInSkipped(true);
            setSignInSkipped(true);
          }}
        />
        {import.meta.env.DEV && <CopyEditToggle />}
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
          {view.name !== 'reference' && (
            <button type="button" className="link" onClick={() => setView({ name: 'reference' })}>
              Reference
            </button>
          )}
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
            <section className="home-section">
              <h2>Lessons</h2>
              {units.map((unit) => {
                const upNext = unit.lessons.find((l) => !lessons[l.id]);
                const finished = unit.lessons.filter((l) => lessons[l.id]).length;
                return (
                  <div key={unit.id}>
                    <h3 className="unit-title">
                      {unit.title}{' '}
                      <span className="muted small">
                        {finished} of {unit.lessons.length} done
                      </span>
                    </h3>
                    <ol className="lesson-list">
                      {unit.lessons.map((l) => {
                        const done = !!lessons[l.id];
                        const state = done ? 'done' : l === upNext ? 'next' : '';
                        return (
                          <li key={l.id}>
                            <button
                              type="button"
                              className={`lesson-tile ${state}`}
                              data-lesson={l.id}
                              onClick={() => openLesson(l.id)}
                            >
                              <span className="lesson-number" aria-hidden="true">
                                {done ? '✓' : l.number}
                              </span>
                              <span className="lesson-text">
                                <span className="deck-title">{l.title}</span>
                                {l.items.length > 0 && <LetterList items={l.items} className="lesson-preview" />}
                                <span className="lesson-status">{done ? 'Done' : l === upNext ? 'Up next' : ''}</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                );
              })}
            </section>

            <section className="home-section">
              <h2>Flashcards</h2>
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

        {view.name === 'lesson' && lessonIndex >= 0 && (
          <LessonScreen
            key={`${view.lessonId}#${view.run}`}
            lesson={allLessons[lessonIndex]}
            next={allLessons[lessonIndex + 1]}
            lookAlikes={LOOK_ALIKES}
            autoPlay={settings.autoPlay}
            onComplete={completeLesson}
            onOpen={openLesson}
            onExit={() => setView({ name: 'home' })}
          />
        )}

        {view.name === 'reference' && <Reference />}
      </main>
      {import.meta.env.DEV && <CopyEditToggle />}
    </div>
  );
}
