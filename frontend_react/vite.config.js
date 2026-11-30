import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Sanity and contact_api only accept requests from this origin during development.
const server = { host: 'localhost', port: 3000, strictPort: true };

export default defineConfig({
  plugins: [react()],
  server,
  preview: server,
  // gh-pages publishes this folder.
  build: { outDir: 'build' },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js'
  }
});
