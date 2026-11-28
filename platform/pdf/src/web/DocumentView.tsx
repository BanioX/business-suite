// Origin: BanioX/Rettich apps/web/src/features/reports/ReportViewPage.tsx @ 0ac1fd2 — adapted: a modal view over the page with the actions print, share and close; the PDF comes from the caller; the pages are drawn by a renderer that can be replaced in a test
import { PrintButton, ShareButton, type PrintPdf } from '@onestrand/web-device/web';
import { resolveCatalogue, type Translation } from '@onestrand/i18n';
import { Button } from '@onestrand/ui';
import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { renderPdfPages, type PageRenderer } from './render-pages';
import { viewMessages, type ViewMessages } from './messages';

export interface DocumentViewProps {
  open: boolean;
  onClose: () => void;
  /** The document: `buildPdf` makes it when the view opens, `fileName` and `title` as for the print button. */
  pdf: PrintPdf;
  /** The texts in the language of the person; a missing key falls back to de-CH. */
  translation?: Translation<ViewMessages> | undefined;
  /** How the pages are drawn. Default: pdf.js on the device. A test hands in its own. */
  renderPages?: PageRenderer | undefined;
}

type State =
  | { phase: 'loading' }
  | { phase: 'failed' }
  | { phase: 'unseen'; file: File }
  | { phase: 'ready'; file: File; pages: readonly string[] };

/** The widest a page is drawn, in CSS pixels: on a wide screen it stands in the middle, not stretched. */
const MAX_PAGE_WIDTH = 820;
/** The space left and right of a page. */
const SIDE_GAP = 24;

/**
 * The document before it goes to paper: every page of the PDF, as pictures, over the whole
 * screen, with «Drucken», «Teilen» and «Schliessen» under it. The PDF is made when the view
 * opens and drawn at the width of the screen, so a page reads the same on iPhone, iPad and web.
 * The same file goes to the print button and the share button: what the person saw is what leaves
 * the device. Built on `<dialog>` and `showModal()`, so it lies above everything and the page
 * behind it is inert; the focus starts on «Schliessen» and returns to what opened it.
 */
export function DocumentView({
  open,
  onClose,
  pdf,
  translation,
  renderPages = renderPdfPages,
}: DocumentViewProps) {
  const texts = useMemo(() => resolveCatalogue(viewMessages, translation), [translation]);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const native = useRef(false);
  const [state, setState] = useState<State>({ phase: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const { buildPdf, fileName } = pdf;

  useEffect(() => {
    const element = dialog.current;
    if (element === null || !open) {
      return;
    }
    const opener = document.activeElement;
    native.current = typeof element.showModal === 'function';
    if (native.current) {
      element.showModal();
    } else {
      element.setAttribute('open', '');
    }
    close.current?.focus();
    return () => {
      if (native.current) {
        element.close();
      } else {
        element.removeAttribute('open');
      }
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, [open]);

  // Make the PDF and draw its pages, once per opening (and per «Noch einmal»).
  useEffect(() => {
    if (!open || buildPdf === undefined) {
      return;
    }
    const run = { cancelled: false };
    void (async () => {
      let file: File;
      let bytes: Uint8Array;
      try {
        const blob = await buildPdf();
        file = new File([blob], fileName, { type: 'application/pdf' });
        bytes = new Uint8Array(await blob.arrayBuffer());
      } catch {
        if (!run.cancelled) {
          setState({ phase: 'failed' });
        }
        return;
      }
      try {
        const available = scroller.current?.clientWidth ?? MAX_PAGE_WIDTH;
        const width = Math.max(200, Math.min(MAX_PAGE_WIDTH, available - SIDE_GAP));
        const pages = await renderPages(bytes, width);
        if (!run.cancelled) {
          setState({ phase: 'ready', file, pages });
        }
      } catch {
        // The file exists; only drawing it failed (for example offline): print and share stay.
        if (!run.cancelled) {
          setState({ phase: 'unseen', file });
        }
      }
    })();
    return () => {
      // The next opening, or the next try, starts from «wird vorbereitet», never from old pages.
      run.cancelled = true;
      setState({ phase: 'loading' });
    };
  }, [open, buildPdf, fileName, renderPages, attempt]);

  // The file the view shows is the file that is printed and shared: hand it on, not a new build.
  const file = state.phase === 'ready' || state.phase === 'unseen' ? state.file : null;
  const shown = useCallback(
    () => (file === null ? Promise.reject(new Error('no file')) : Promise.resolve(file)),
    [file],
  );
  const printPdf: PrintPdf = useMemo(
    () => ({ buildPdf: file === null ? undefined : shown, fileName, title: pdf.title }),
    [file, shown, fileName, pdf.title],
  );

  function onCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-modal="true"
      aria-label={pdf.title ?? fileName}
      onCancel={onCancel}
      onKeyDown={(event) => {
        if (!native.current && event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 m-0 h-dvh max-h-none w-full max-w-none flex-col border-0 bg-ground p-0 pt-[env(safe-area-inset-top)] text-fg backdrop:bg-scrim open:flex"
    >
      {open ? (
        <>
          <div className="flex items-center justify-between gap-3 px-4 py-2">
            <p className="min-w-0 truncate font-semibold">{pdf.title ?? fileName}</p>
            <button
              ref={close}
              type="button"
              onClick={onClose}
              aria-label={texts.close}
              title={texts.close}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-fg shadow-card hover:bg-surface-muted"
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <div
            ref={scroller}
            role="region"
            aria-label={texts.pages}
            // A page scrolls up and down inside the view; the screen behind it stays where it is.
            className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-3"
          >
            {state.phase === 'ready' ? (
              <ol className="mx-auto flex max-w-[820px] flex-col gap-3">
                {state.pages.map((src, index) => (
                  <li key={index} className="list-none">
                    <img
                      src={src}
                      alt={texts.page(index + 1, state.pages.length)}
                      className="block h-auto w-full rounded-lg bg-white shadow-card"
                    />
                  </li>
                ))}
              </ol>
            ) : null}
            {state.phase === 'loading' ? (
              <p role="status" className="py-12 text-center text-muted">
                {texts.loading}
              </p>
            ) : null}
            {state.phase === 'unseen' ? (
              <div
                role="alert"
                className="mx-auto flex max-w-md flex-col items-center gap-4 py-12 text-center"
              >
                <p>{texts.pagesUnavailable}</p>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setAttempt((count) => count + 1);
                  }}
                >
                  {texts.retry}
                </Button>
              </div>
            ) : null}
            {state.phase === 'failed' ? (
              <div
                role="alert"
                className="mx-auto flex max-w-md flex-col items-center gap-4 py-12 text-center"
              >
                <p>{texts.failed}</p>
                <Button
                  onClick={() => {
                    setAttempt((count) => count + 1);
                  }}
                >
                  {texts.retry}
                </Button>
              </div>
            ) : null}
          </div>
          <div className="flex gap-2 border-t border-line bg-app px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Button variant="secondary" fullWidth className="min-w-0 flex-1" onClick={onClose}>
              {texts.close}
            </Button>
            <div className="min-w-0 flex-1">
              <ShareButton file={file} title={pdf.title} fullWidth />
            </div>
            <div className="min-w-0 flex-1">
              <PrintButton pdf={printPdf} variant="primary" fullWidth disabled={file === null} />
            </div>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
