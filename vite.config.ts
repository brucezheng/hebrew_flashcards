import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { copyEditor } from './scripts/vite-copy-editor.ts';

export default defineConfig({
  // copyEditor: in `npm run dev`, lets the in-app copy editor save to src/content/.
  plugins: [react(), copyEditor()],
  build: {
    // Firebase (cloud sync) is a lazily loaded ~580 kB chunk; the app itself is far smaller.
    chunkSizeWarningLimit: 700,
  },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    // The copy loader lists src/content/ with import.meta.glob. A cached transform
    // of it would miss newly added files, so don't cache transforms across runs.
    fsModuleCache: false,
  },
});
