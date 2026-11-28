import { useEffect, useState, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import type { ComposedEdition } from '@onestrand/manifest';
import {
  openEditionData,
  WebDataError,
  type EditionData,
  type OpenEditionOptions,
} from '@onestrand/web-data';
import { useShellConfig } from './config';
import type { ShellMessages } from './messages';

/** What the person sees instead of the app while the data is not open. */
export type StartState =
  | { status: 'opening' }
  | { status: 'ready'; data: EditionData }
  /** Another tab holds the old version of the database open. */
  | { status: 'blocked' }
  /** This tab runs an old version; another tab upgraded the database. */
  | { status: 'outdated' }
  /** The database is newer than this app. */
  | { status: 'newer' }
  | { status: 'failed' };

export interface EditionStartProps {
  readonly composed: ComposedEdition;
  readonly options: OpenEditionOptions;
  /** Opens the data; `openEditionData` unless a test passes its own. */
  readonly open?: typeof openEditionData | undefined;
  readonly texts?: ShellMessages | undefined;
  readonly reload?: (() => void) | undefined;
  /** The app, once the data is open: pick the business and mount `EditionShell`. */
  readonly children: (data: EditionData) => ReactNode;
}

/** The state of the start as a hook, so the rules are testable without a page. */
export function useEditionStart(
  composed: ComposedEdition,
  options: OpenEditionOptions,
  open: typeof openEditionData = openEditionData,
): StartState {
  const [state, setState] = useState<StartState>({ status: 'opening' });
  useEffect(() => {
    let current = true;
    const set = (next: StartState) => {
      if (current) {
        setState(next);
      }
    };
    open(composed, {
      ...options,
      // Another tab keeps the old database open: say so, and keep waiting; it goes on when that tab lets go.
      onBlocked: () => {
        set({ status: 'blocked' });
        options.onBlocked?.();
      },
      // A new version was opened elsewhere: this tab must reload before it writes anything.
      onVersionChange: () => {
        set({ status: 'outdated' });
        options.onVersionChange?.();
      },
    }).then(
      (data) => {
        set({ status: 'ready', data });
      },
      (error: unknown) => {
        set({
          status: error instanceof WebDataError && error.code === 'downgrade' ? 'newer' : 'failed',
        });
      },
    );
    return () => {
      current = false;
    };
    // The edition and the options are fixed for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}

/**
 * The start of the app: opens the database of the edition and says, in words, what the person
 * can do when it does not open: close the other tab (`blocked`), reload for the new version
 * (`outdated`, `newer`), or free space (`failed`). No error screen without a way forward.
 */
export function EditionStart({
  composed,
  options,
  open,
  texts,
  reload,
  children,
}: EditionStartProps) {
  const fallbackTexts = useShellConfig().texts;
  const t = (texts ?? fallbackTexts).start;
  const state = useEditionStart(composed, options, open);
  if (state.status === 'ready') {
    return <>{children(state.data)}</>;
  }
  const page = {
    opening: { title: t.opening, text: undefined },
    blocked: { title: t.blockedTitle, text: t.blockedText },
    outdated: { title: t.outdatedTitle, text: t.outdatedText },
    newer: { title: t.newerTitle, text: t.newerText },
    failed: { title: t.failedTitle, text: t.failedText },
  }[state.status];
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <h1 className="large-title" role={state.status === 'opening' ? 'status' : undefined}>
        {page.title}
      </h1>
      {page.text === undefined ? null : <p role="status">{page.text}</p>}
      {state.status === 'blocked' || state.status === 'opening' ? null : (
        <button
          type="button"
          onClick={
            reload ??
            (() => {
              window.location.reload();
            })
          }
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-5 font-semibold text-on-accent"
        >
          <RefreshCw size={18} aria-hidden="true" />
          {t.reload}
        </button>
      )}
    </main>
  );
}
