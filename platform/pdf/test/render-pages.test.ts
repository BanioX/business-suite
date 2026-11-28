import { describe, expect, it, vi } from 'vitest';

const getDocument = vi.hoisted(() =>
  vi.fn((_options: unknown) => {
    return {
      promise: Promise.resolve({ numPages: 0 }),
      destroy: () => Promise.resolve(),
    };
  }),
);

vi.mock('pdfjs-dist', () => ({ getDocument, GlobalWorkerOptions: {} }));
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '/worker.mjs' }));

describe('the page renderer', () => {
  it('opens the file with the WebAssembly decoders off and a copy of the bytes', async () => {
    const { renderPdfPages } = await import('../src/web/render-pages');
    const bytes = new Uint8Array([1, 2, 3]);
    await expect(renderPdfPages(bytes, 600)).resolves.toEqual([]);
    const options = getDocument.mock.calls[0]?.[0] as { data: Uint8Array; useWasm: boolean };
    expect(options.useWasm).toBe(false);
    expect(options.data).toEqual(bytes);
    expect(options.data).not.toBe(bytes);
  });
});
