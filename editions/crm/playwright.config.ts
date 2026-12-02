// E2E of the edition «Vor Ort» (order W0-03, stage 4b): the built app in the preview server,
// which applies public/_headers, so the tests run under the policy of the host.
//   pnpm --filter @onestrand-edition/field e2e      (builds first)
// Browsers are preinstalled; never `playwright install`. PW_CHROMIUM_EXECUTABLE overrides the path.
import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4174);
const executablePath = process.env.PW_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    launchOptions: { ...(executablePath ? { executablePath } : {}), args: ['--no-sandbox'] },
  },
  webServer: {
    command: `pnpm exec vite preview --configLoader runner --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
