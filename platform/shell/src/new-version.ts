// Origin: BanioX/Randen apps/web/src/app/new-version.ts @ e0f0907 — adapted: the key carries the prefix of the edition and the storage is a parameter
/**
 * After an update the open app may still run the old code and ask for page chunks that no longer
 * exist on the server (the host then answers with index.html, the service worker has already
 * dropped the old cache). One reload fetches the new version. A time guard prevents a reload
 * loop if the chunk is missing for another reason.
 */

/** How browsers report a module that could not be loaded (Chrome, Firefox, Safari). */
const STALE_BUILD =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|is not a valid JavaScript MIME type|Unable to preload CSS/i;

export function isStaleBuildError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : undefined;
  return message !== undefined && STALE_BUILD.test(message);
}

/** The name of the mark in the storage of the session; the app adds its own prefix. */
export const RELOAD_MARK = 'reloaded-for-update';
/** A second failure within this time is a real error, not an update: show it instead. */
export const GUARD_MS = 30_000;

export type MarkStore = Pick<Storage, 'getItem' | 'setItem'>;

function sessionStore(): MarkStore | undefined {
  try {
    return window.sessionStorage;
  } catch {
    // Storage can be blocked (private mode, settings): then no automatic reload.
    return undefined;
  }
}

/** True if no automatic reload happened in the last 30 seconds. */
export function mayReloadForUpdate(
  key = RELOAD_MARK,
  store: MarkStore | undefined = sessionStore(),
  now = Date.now(),
): boolean {
  try {
    const last = Number(store?.getItem(key) ?? 0);
    return store !== undefined && now - last > GUARD_MS;
  } catch {
    return false;
  }
}

/** Reloads once for a new version; returns false if the guard stops it. */
export function reloadForUpdate(
  key = RELOAD_MARK,
  store: MarkStore | undefined = sessionStore(),
  now = Date.now(),
  reload: () => void = () => {
    window.location.reload();
  },
): boolean {
  if (!mayReloadForUpdate(key, store, now)) {
    return false;
  }
  try {
    store?.setItem(key, String(now));
  } catch {
    return false;
  }
  reload();
  return true;
}
