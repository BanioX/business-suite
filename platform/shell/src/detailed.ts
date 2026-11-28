import { useCallback, useSyncExternalStore } from 'react';
import type { DeviceStore } from '@onestrand/web-data';

/**
 * The view of this device: «Erweitert» shows the detailed evaluations and the history of the
 * functions the business uses; off shows the essentials. A view, no business data: it lives in
 * the store of the device under the prefix of the edition, never in a backup (row SE-02).
 */
export const DETAILED_NAME = 'view.detailed';

const listeners = new Set<() => void>();

/** Nothing stored, or something unreadable, counts as «Erweitert»: nobody loses a function by accident. */
export function readDetailed(store: DeviceStore): boolean {
  try {
    return store.get(DETAILED_NAME) !== 'off';
  } catch {
    return true;
  }
}

export function writeDetailed(store: DeviceStore, detailed: boolean): void {
  try {
    store.set(DETAILED_NAME, detailed ? 'on' : 'off');
  } catch {
    // The device refused to store the choice: it holds until the page closes.
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The view of this device and a way to switch it, live: every surface follows a switch at once. */
export function useDetailedSwitch(
  store: DeviceStore,
): readonly [boolean, (detailed: boolean) => void] {
  const detailed = useSyncExternalStore(
    subscribe,
    () => readDetailed(store),
    () => readDetailed(store),
  );
  const set = useCallback(
    (value: boolean) => {
      writeDetailed(store, value);
    },
    [store],
  );
  return [detailed, set];
}
