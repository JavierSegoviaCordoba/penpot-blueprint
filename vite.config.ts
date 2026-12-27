import react from '@vitejs/plugin-react';
import { defineConfig, type ViteUserConfig } from 'vitest/config';

const single = (
  entry: string,
  build: { outDir?: string; format: 'iife' | 'es'; file: string },
): ViteUserConfig => ({
  publicDir: false,
  build: {
    outDir: build.outDir,
    emptyOutDir: false,
    // penpot-cli runs it with Node.
    ...(build.format === 'es' && { target: 'node22', rollupOptions: { external: /^node:/ } }),
    lib: { entry, formats: [build.format], name: 'reader', fileName: () => build.file },
  },
});

/** What is not the window: each one is one piece of code without imports, so it has its own build. */
const others: Record<string, ViteUserConfig> = {
  plugin: single('src/plugin/main.ts', { format: 'iife', file: 'plugin.js' }),
  // What reads a file from penpot-cli. It goes inside of the next one.
  reader: single('src/cli/reader.ts', { outDir: 'build', format: 'iife', file: 'reader.js' }),
  extension: single('src/cli/extension.ts', { format: 'es', file: 'penpot-cli.js' }),
};

const site: ViteUserConfig = {
  plugins: [react()],
  base: './',
  server: { port: 4401, strictPort: true, cors: true },
  preview: { port: 4401, strictPort: true, cors: true },
  test: { environment: 'happy-dom', include: ['test/**/*.test.{ts,tsx}'] },
};

export default defineConfig(({ mode }) => others[mode] ?? site);
