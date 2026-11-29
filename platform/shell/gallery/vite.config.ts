// The gallery of the shell: the frame with a made-up industry, for the eyes of the product owner;
// never shipped (W0-03, stage 3a).
//   pnpm --filter @onestrand/shell gallery          serves it on http://localhost:5180
// `?who=owner|staff|viewer`, `?path=/mehr`, `?scheme=dark|light` choose what it shows.
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { themeCss } from '../../ui/src/theme';
import { exampleTheme } from '../../ui/test/example-theme';

const THEME_MODULE = 'virtual:theme.css';
const RESOLVED = `\0${THEME_MODULE}`;

function theme(): Plugin {
  return {
    name: 'onestrand-shell-gallery-theme',
    resolveId: (id) => (id === THEME_MODULE ? RESOLVED : undefined),
    load: (id) => (id === RESOLVED ? themeCss(exampleTheme) : undefined),
  };
}

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [tailwindcss(), theme()],
  server: { port: 5180, strictPort: true },
  build: { outDir: fileURLToPath(new URL('../dist', import.meta.url)), emptyOutDir: true },
});
