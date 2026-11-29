import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: 'customers',
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
