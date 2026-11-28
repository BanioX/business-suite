import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'pdf',
    // The logic runs on Node and needs no DOM; the view renders into jsdom. One environment for
    // both keeps `File` and `Blob` the same for both.
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['test/setup.ts'],
  },
});
