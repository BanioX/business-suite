import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'customers',
    // The logic needs no DOM; the pages render into jsdom. One environment for both.
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['test/setup.ts'],
  },
});
