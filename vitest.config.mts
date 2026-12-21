import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    // Run through Vitest, so tests can stand in for the Next.js parts it uses.
    server: { deps: { inline: ['better-auth'] } },
  },
});
