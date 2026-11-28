// Origin: BanioX/Rettich apps/web/src/features/reports/render-pdf.ts @ 0ac1fd2 — adapted: bytes in instead of a Blob, errors named, the canvas is released after each page; the one file of the package that loads a module on demand (see eslint.config.js)

/** Draws every page of a PDF as a picture at a CSS width: `(bytes, width) => addresses of pictures`. */
export type PageRenderer = (bytes: Uint8Array, width: number) => Promise<readonly string[]>;

/** The pictures are sharp up to this pixel density; more costs memory and shows nothing. */
const MAX_DENSITY = 3;

/**
 * Draws every page of a PDF as a picture on the device with pdf.js (Apache-2.0), self-hosted: the
 * library and its worker are fetched from the app's own origin, only when a document opens, and
 * nothing is loaded from the network (CSP `'self'`; pdf.js 6 has no `eval` path and no option
 * for it, and `useWasm: false` keeps its WebAssembly decoders off: our files hold PNG and JPEG). A lighter way does
 * not exist on the iPhone: its browser shows the first page of a PDF in a frame and nothing
 * else. `width` is the CSS width the pages are shown at.
 */
export const renderPdfPages: PageRenderer = async (bytes, width) => {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  // pdf.js takes the memory of the array it is given: hand it a copy.
  const task = pdfjs.getDocument({ data: bytes.slice(), useWasm: false });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number);
      const density = Math.min(window.devicePixelRatio, MAX_DENSITY);
      const scale = (width * density) / page.getViewport({ scale: 1 }).width;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      pages.push(canvas.toDataURL('image/png'));
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
    }
    return pages;
  } finally {
    await task.destroy();
  }
};
