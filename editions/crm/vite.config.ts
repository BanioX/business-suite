// Origin: BanioX/Randen apps/web/vite.config.ts @ e0f0907 — adapted: the theme is written to a CSS file at build, the preview applies the _headers file (parser of the test kit), jsPDF parts and the worker of pdf.js are handled, no Dexie chunk, the app is the edition of the suite
// The build of the edition «Onestrand CRM» (order A-01, decision S-31).
//   pnpm --filter @onestrand-edition/crm dev|build|preview
// Four things this file does that the app cannot do for itself:
//  - the CSS of the theme (`themeCss`) is written into a file at build time, because the policy
//    allows no inline style (`virtual:theme.css`, as in the galleries of the kit);
//  - `public/_headers` is applied by `vite preview`, so local runs and E2E have the policy of
//    the host;
//  - the three optional parts of jsPDF that no edition uses are an empty module;
//  - the app becomes installable and works without reception: the service worker precaches the
//    app and the worker of pdf.js; nothing foreign is cached at run time.
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseHeadersFile } from '@onestrand/testing';
import { themeCss } from '@onestrand/ui';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { theme } from './theme';

const THEME_MODULE = 'virtual:theme.css';
const RESOLVED = `\0${THEME_MODULE}`;

function themePlugin(): Plugin {
  return {
    name: 'crm:theme',
    resolveId: (id) => (id === THEME_MODULE ? RESOLVED : undefined),
    load: (id) => (id === RESOLVED ? themeCss(theme) : undefined),
  };
}

/** Applies `public/_headers` in `vite preview`, so a local run and the E2E tests have the policy of the host. */
function staticHeaders(file: URL): Plugin {
  return {
    name: 'crm:static-headers',
    configurePreviewServer(server) {
      const rules = parseHeadersFile(readFileSync(file, 'utf8'));
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url ?? '/', 'http://localhost').pathname;
        for (const rule of rules.filter(({ pattern }) => pattern.test(path))) {
          for (const [name, value] of rule.headers) {
            res.setHeader(name, value);
          }
        }
        next();
      });
    },
  };
}

/** Optional parts of jsPDF that no edition calls: an empty module instead. */
const unusedPdfPart = fileURLToPath(
  new URL('../../platform/pdf/src/unused-part.ts', import.meta.url),
);

export default defineConfig({
  resolve: {
    alias: { html2canvas: unusedPdfPart, canvg: unusedPdfPart, dompurify: unusedPdfPart },
  },
  build: {
    rolldownOptions: {
      // `"use client"` in lucide-react is a hint for servers that render components; a static app has none.
      onLog(level, log, handler) {
        if (log.code !== 'MODULE_LEVEL_DIRECTIVE') {
          handler(level, log);
        }
      },
      output: {
        // Libraries change rarely, the app often: separate chunks stay cached across releases.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler|cookie-es|@remix-run)[\\/]/,
            },
            { name: 'data', test: /node_modules[\\/]zod[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [
    tailwindcss(),
    themePlugin(),
    staticHeaders(new URL('public/_headers', import.meta.url)),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        // Everything the app needs is precached, so it works in a cellar without reception: the
        // app, its styles, its icons and the worker of pdf.js (about 1 MB, fetched only when a
        // document opens, but it must be there offline). No runtime caching of anything.
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2,webmanifest}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: [],
      },
      manifest: {
        name: 'Onestrand CRM',
        short_name: 'CRM',
        description: 'Arbeit vor Ort festhalten: auf dem Gerät, ohne Konto, auch ohne Empfang.',
        lang: 'de-CH',
        display: 'standalone',
        // iPhone, iPad upright and on its side, and the browser: no orientation is forced.
        orientation: 'any',
        categories: ['business', 'productivity'],
        start_url: '/',
        scope: '/',
        theme_color: '#f4f6f9',
        background_color: '#f4f6f9',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
});
