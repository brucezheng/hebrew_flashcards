import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-serif-hebrew/hebrew-400.css';
import '@fontsource/noto-serif-hebrew/hebrew-600.css';
import './styles.css';
import { App } from './App';
import { speaker } from './audio/speaker';
import { ui } from './copy/content';

document.title = ui('app.name').text.trim();

speaker.init();
if (import.meta.env.DEV) (window as unknown as { __speaker: typeof speaker }).__speaker = speaker;

// The lesson review (src/review/), in `npm run dev` and the PR previews only. Written
// out here rather than imported (DEV_TOOLS in DevChips.tsx), so the build can see
// it's false in production and leave the review out of the bundle altogether.
const ReviewApp =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? lazy(() => import('./review/ReviewApp')) : null;
const reviewing = ReviewApp && /^\/review(\/|$)/.test(window.location.pathname);

// The vocab prototype (src/prototypes/vocab/), in the same builds only.
const VocabApp =
  import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true' ? lazy(() => import('./prototypes/vocab/VocabApp')) : null;
const vocab = VocabApp && /^\/prototype\/vocab(\/|$)/.test(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {ReviewApp && reviewing ? (
      <Suspense>
        <ReviewApp />
      </Suspense>
    ) : VocabApp && vocab ? (
      <Suspense>
        <VocabApp />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
