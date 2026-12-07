import { useLayoutEffect } from 'react';

/**
 * Whenever `key` changes, jump the page to `top` (the top, by default) before
 * it paints. The app swaps screens without a page load, so without this a new
 * screen opens wherever the last one was scrolled to, which on a phone can be
 * well past its heading.
 */
export function useScrollTop(key: string, top: () => number = () => 0) {
  useLayoutEffect(() => {
    window.scrollTo({ top: top(), left: 0, behavior: 'instant' });
  }, [key]);
}
