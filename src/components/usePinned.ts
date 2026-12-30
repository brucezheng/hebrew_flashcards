import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/** Wide enough that nothing is pinned to the foot of the screen: what's said after an answer, and a lesson's buttons, follow what's on the page. */
export const IN_PAGE = '(min-width: 521px)';

/** Whether a media query matches, kept up to date as the window changes. */
export function useMatches(media: string): boolean {
  const [matches, setMatches] = useState(() => (typeof window !== 'undefined' && window.matchMedia?.(media).matches) || false);
  useLayoutEffect(() => {
    const query = window.matchMedia?.(media);
    if (!query) return;
    const changed = () => setMatches(query.matches);
    changed();
    query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
  }, [media]);
  return matches;
}

/** Whether the screen is that wide (IN_PAGE). */
export const useInPage = (): boolean => useMatches(IN_PAGE);

/**
 * Keeps room at the end of the page for something pinned to the foot of the
 * screen (class `pinned`), so everything can be scrolled clear of it, and keeps
 * it above a phone's on-screen keyboard. One at a time. `onSize`: its size, or
 * the screen's, may have changed. With `on` false it does nothing (it's in the
 * page, not pinned).
 */
export function usePinned(ref: RefObject<HTMLElement | null>, onSize?: () => void, on = true) {
  const sized = useRef(onSize);
  sized.current = onSize;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const root = document.documentElement;
    const view = window.visualViewport;
    const place = () => {
      // The keyboard covers the foot of the page without making it shorter. (Zoomed in, the view is smaller for another reason.)
      const covered = view && view.scale === 1 ? Math.max(0, window.innerHeight - view.offsetTop - view.height) : 0;
      el.style.setProperty('--covered', `${covered}px`);
      el.style.setProperty('--view', `${covered > 0 ? view!.height : window.innerHeight}px`);
      root.style.setProperty('--pinned', `${el.offsetHeight + covered}px`);
      sized.current?.();
    };
    root.dataset.pinned = '';
    place();
    const resized = new ResizeObserver(place);
    resized.observe(el);
    window.addEventListener('resize', place);
    view?.addEventListener('resize', place);
    view?.addEventListener('scroll', place);
    return () => {
      resized.disconnect();
      window.removeEventListener('resize', place);
      view?.removeEventListener('resize', place);
      view?.removeEventListener('scroll', place);
      delete root.dataset.pinned;
      root.style.removeProperty('--pinned');
    };
  }, [on]);
}
