import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-serif-hebrew/hebrew-400.css';
import '@fontsource/noto-serif-hebrew/hebrew-600.css';
import './styles.css';
import './components/reader/reader.css';
import { App } from './App';
import { UnsubscribePage } from './components/UnsubscribePage';
import { speaker } from './audio/speaker';
import { ui } from './copy/content';
import { openSettingsLink } from './router/router';

document.title = ui('app.name').text.trim();

speaker.init();
if (import.meta.env.DEV) (window as unknown as { __speaker: typeof speaker }).__speaker = speaker;

// The lesson review (src/review/), in `npm run dev` and the PR previews only. Written
// out here rather than imported (DEV_TOOLS in DevChips.tsx), so the build can see
// it's false in production and leave the review out of the bundle altogether.
const ReviewApp =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? lazy(() => import('./review/ReviewApp')) : null;
const reviewing = ReviewApp && /^\/review(\/|$)/.test(window.location.pathname);

// Vocab's old addresses, from before it launched: it's at /vocab now. Only the dev tools builds ever had them.
if ((import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true') && /^\/prototype\/vocab(\/|$)/.test(window.location.pathname)) {
  window.history.replaceState(null, '', window.location.pathname.replace(/^\/prototype/, ''));
}

openSettingsLink();

// The streak email's Unsubscribe link: a page of its own, as it works without signing in.
const unsubscribing = /^\/unsubscribe\/?$/.test(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {unsubscribing ? (
      <UnsubscribePage />
    ) : ReviewApp && reviewing ? (
      <Suspense>
        <ReviewApp />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
