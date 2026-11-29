// Preview pictures of the edition «Vor Ort» for Alban (order W0-03, stage 4b).
//   pnpm preview:shots [outDir]
// Builds the edition, serves it with the policy of the host, takes «Heute», the list, an entry, the
// capture sheet and the settings at 390 and 1180 px, light and dark, at scale 2, and writes one
// contact sheet `sheet.png`. The server is stopped at the end. Browsers are preinstalled.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const edition = join(root, 'editions/field');
const out = resolve(process.argv[2] ?? join(root, '.previews/field'));
const port = Number(process.env.E2E_PORT ?? 4180);
const base = `http://localhost:${port}`;
const { chromium } = createRequire(join(edition, 'package.json'))('@playwright/test');

const build = spawnSync('pnpm', ['exec', 'vite', 'build', '--configLoader', 'runner'], {
  cwd: edition,
  stdio: 'ignore',
});
if (build.status !== 0) {
  console.error('build failed');
  process.exit(2);
}
const server = spawn(
  'pnpm',
  ['exec', 'vite', 'preview', '--configLoader', 'runner', '--port', String(port), '--strictPort'],
  { cwd: edition, stdio: 'ignore' },
);
const stop = () => server.kill('SIGTERM');
process.on('exit', stop);

const executablePath = process.env.PW_CHROMIUM_EXECUTABLE;
const views = [
  { name: '390', width: 390, height: 844 },
  { name: '1180', width: 1180, height: 820 },
];
const screens = [
  ['heute', async (p) => p.goto(`${base}/?demo`)],
  ['liste', async (p) => p.goto(`${base}/muster/eintraege`)],
  [
    'eintrag',
    async (p) => {
      await p.goto(`${base}/muster/eintraege`);
      await p.getByRole('link', { name: /Eintrag Muster/ }).click();
    },
  ],
  [
    'erfassen',
    async (p) => {
      await p.goto(`${base}/`);
      await p.getByRole('button', { name: 'Erfassen' }).first().click();
    },
  ],
  ['einstellungen', async (p) => p.goto(`${base}/einstellungen/daten`)],
];

try {
  for (let i = 0; i < 100; i += 1) {
    if ((await fetch(base).catch(() => null))?.ok) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox'],
  });
  const files = [];
  for (const scheme of ['light', 'dark']) {
    for (const view of views) {
      const context = await browser.newContext({
        viewport: { width: view.width, height: view.height },
        deviceScaleFactor: 2,
        colorScheme: scheme,
      });
      const page = await context.newPage();
      await page.goto(`${base}/?demo`);
      await page
        .getByRole('link', { name: /Eintrag Beispiel/ })
        .first()
        .waitFor({ timeout: 15000 });
      for (const [name, go] of screens) {
        await go(page);
        await page.waitForTimeout(700);
        const file = `${name}-${view.name}-${scheme}.png`;
        await page.screenshot({ path: join(out, file) });
        files.push({ file, name, view: view.name, scheme });
      }
      await context.close();
    }
  }
  const cell = (f) =>
    `<figure><img src="data:image/png;base64,${readFileSync(join(out, f.file)).toString('base64')}" class="v${f.view}"><figcaption>${f.name} ${f.view} ${f.scheme}</figcaption></figure>`;
  const rows = ['light', 'dark']
    .flatMap((scheme) =>
      ['390', '1180'].map((v) => files.filter((f) => f.scheme === scheme && f.view === v)),
    )
    .map((row) => `<div class="row">${row.map(cell).join('')}</div>`)
    .join('');
  writeFileSync(
    join(out, 'sheet.html'),
    `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#888;font:12px system-ui}.row{display:flex;gap:12px;margin-bottom:16px;align-items:flex-start}figure{margin:0}img.v390{width:220px}img.v1180{width:340px}figcaption{color:#fff;margin-top:4px}</style>${rows}`,
  );
  const sheet = await browser.newPage({ viewport: { width: 1800, height: 900 } });
  await sheet.goto(`file://${join(out, 'sheet.html')}`);
  await sheet.screenshot({ path: join(out, 'sheet.png'), fullPage: true });
  rmSync(join(out, 'sheet.html'));
  await browser.close();
  console.log(`pictures: ${files.length}, sheet: ${join(out, 'sheet.png')}`);
} finally {
  stop();
}
