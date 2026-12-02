// Confetti when a lesson is finished. Adapted from BibleProject's web app
// (thebibleproject/web, app/components/confetti): the same Rive animation,
// played once. Differences: the Rive runtime (WebAssembly) is served from this
// app instead of a CDN, and reduced motion is checked once on show.

import { useEffect, useRef } from 'react';
import type { Rive } from '@rive-app/canvas';
import riveWasm from '@rive-app/canvas/rive.wasm?url';
import riveFallbackWasm from '@rive-app/canvas/rive_fallback.wasm?url';

const CONFETTI_URL = `${import.meta.env.BASE_URL}animations/bp_confetti_v004.riv`;
const ARTBOARDS = {
  fall: { landscape: 'MainAB_fall_16-9', portrait: 'MainAB_fall_9-16' },
  explode: { landscape: 'MainAB_explode_16-9', portrait: 'MainAB_explode_9-16' },
};

export function Confetti({ variant = 'fall' }: { variant?: keyof typeof ARTBOARDS }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let instance: Rive | undefined;
    let cancelled = false;
    import('@rive-app/canvas')
      .then((rive) => {
        const canvas = ref.current;
        if (!canvas || cancelled) return;
        rive.RuntimeLoader.setWasmUrl(riveWasm);
        rive.RuntimeLoader.setWasmFallbackUrl(riveFallbackWasm);
        const landscape = canvas.clientHeight < canvas.clientWidth;
        instance = new rive.Rive({
          canvas,
          src: CONFETTI_URL,
          artboard: ARTBOARDS[variant][landscape ? 'landscape' : 'portrait'],
          layout: new rive.Layout({ fit: rive.Fit.Cover, alignment: rive.Alignment.Center }),
          autoplay: false,
          onLoop: () => instance?.pause(), // play once
          onLoad: () => {
            instance?.resizeDrawingSurfaceToCanvas();
            instance?.play();
          },
        });
      })
      .catch(() => {
        // Decoration only: without it the screen is the same.
      });
    return () => {
      cancelled = true;
      instance?.cleanup();
    };
  }, [variant]);

  return (
    <div className="confetti" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
