import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Penpot runs plugin.js as one piece of code without imports, so it has its own build.
const plugin = defineConfig({
  publicDir: false,
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'src/plugin/main.ts',
      formats: ['iife'],
      name: 'blueprint',
      fileName: () => 'plugin.js',
    },
  },
});

const site = defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 4401, strictPort: true, cors: true },
  preview: { port: 4401, strictPort: true, cors: true },
  build: { rolldownOptions: { input: ['index.html', 'demo.html'] } },
  test: { environment: 'happy-dom', include: ['test/**/*.test.{ts,tsx}'] },
});

export default defineConfig(({ mode }) => (mode === 'plugin' ? plugin : site));
