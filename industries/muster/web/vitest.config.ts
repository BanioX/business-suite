import { defineProject } from 'vitest/config';

// The project of an industry is named `<id>-<part>` (see industries/muster/core/vitest.config.ts).
export default defineProject({
  test: {
    name: 'muster-web',
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['test/setup.ts'],
  },
});
