// The gallery of the PDF: a page for the eyes of the product owner, never shipped (P-11, W0-03).
//   pnpm --filter @onestrand/pdf gallery    serves it on http://localhost:5182
// `?doc=overview|strips|form` opens that document in the view at once, `?scheme=dark` the dark mode.
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** The optional parts of jsPDF that the package never calls: an empty module instead (see src/unused-part.ts). */
const unusedPdfPart = fileURLToPath(new URL('../src/unused-part.ts', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [tailwindcss()],
  resolve: {
    alias: { html2canvas: unusedPdfPart, canvg: unusedPdfPart, dompurify: unusedPdfPart },
  },
  server: { port: 5182, strictPort: true },
  build: { outDir: fileURLToPath(new URL('../dist', import.meta.url)), emptyOutDir: true },
});
