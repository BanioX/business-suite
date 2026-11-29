import type { Id } from '@onestrand/core';
import { DEVICE_NAMES, type DeviceStore } from '@onestrand/web-data';
import { checksumOf, type Device } from '@onestrand/web-device';

/**
 * The mode of a device (P-06, P-09): a device dedicated to one page of one function, like a
 * counter. The mode is chosen from the register of the functions (`deviceModesFor`), kept on the
 * device per business (`mode:<id>`), and left only with a PIN. The PIN is never stored: only a
 * salted hash (`modepin:<id>` as `salt:hash`), on the device and in no backup (row SE-17). Wrong
 * PINs are counted on the device (`modetries:<id>` as `count:until`): after `FREE_TRIES` in a row
 * the device makes the person wait, a minute first and twice as long after each further wrong
 * one, up to `MAX_WAIT_MS`; a reload does not reset it. It keeps a customer from the other pages
 * of a shared device; it is no lock against a person who has the device in their hands (that is
 * the app lock, not built yet, TD-163).
 */
export const NORMAL_MODE = 'normal';
export const MIN_PIN_LENGTH = 4;
export const MAX_PIN_LENGTH = 12;

/** Wrong PINs in a row before the device asks the person to wait. */
export const FREE_TRIES = 5;
/** The first wait; it doubles with each further wrong PIN, up to `MAX_WAIT_MS`. */
export const FIRST_WAIT_MS = 60_000;
export const MAX_WAIT_MS = 15 * 60_000;

export const modePinName = (businessId: Id): string => `modepin:${businessId}`;
export const modeTriesName = (businessId: Id): string => `modetries:${businessId}`;

/** How a try to leave the mode went; `waitMs` above 0: no PIN is checked before that time. */
export interface LeaveResult {
  readonly left: boolean;
  readonly waitMs: number;
}

/** The wait after the given number of wrong PINs in a row. */
export function waitAfter(failures: number): number {
  return failures < FREE_TRIES
    ? 0
    : Math.min(FIRST_WAIT_MS * 2 ** (failures - FREE_TRIES), MAX_WAIT_MS);
}

function readTries(store: DeviceStore, businessId: Id): { failures: number; until: number } {
  const [count = '', until = ''] = (store.get(modeTriesName(businessId)) ?? '').split(':');
  const failures = Number(count);
  const end = Number(until);
  return {
    failures: Number.isSafeInteger(failures) && failures > 0 ? failures : 0,
    until: Number.isFinite(end) ? end : 0,
  };
}

/** A PIN is four to twelve digits. */
export function pinProblem(pin: string): 'short' | 'form' | undefined {
  if (!/^\d+$/.test(pin) || pin.length > MAX_PIN_LENGTH) {
    return 'form';
  }
  return pin.length < MIN_PIN_LENGTH ? 'short' : undefined;
}

/** The mode this device is in; `normal` where nothing is stored or the register no longer offers it. */
export function readMode(store: DeviceStore, businessId: Id, offered: readonly string[]): string {
  try {
    const stored = store.get(DEVICE_NAMES.deviceMode(businessId));
    return stored !== undefined && stored !== NORMAL_MODE && offered.includes(stored)
      ? stored
      : NORMAL_MODE;
  } catch {
    return NORMAL_MODE;
  }
}

async function hashOf(device: Device, salt: string, pin: string): Promise<string> {
  return checksumOf(device, new TextEncoder().encode(`${salt}:${pin}`));
}

/**
 * Puts the device in a mode with a PIN. The caller has checked that the person holds the right
 * «Einstellungen» (the section of the page shows only to them); this writes what it is told.
 * Returns false where the PIN is not a PIN or the device refuses to store it: then nothing
 * changed, so a device is never left in a mode that has no PIN.
 */
export async function enterMode(
  store: DeviceStore,
  device: Device,
  businessId: Id,
  mode: string,
  pin: string,
  salt: string,
): Promise<boolean> {
  if (pinProblem(pin) !== undefined || mode === NORMAL_MODE) {
    return false;
  }
  try {
    store.remove(modeTriesName(businessId));
    store.set(modePinName(businessId), `${salt}:${await hashOf(device, salt, pin)}`);
    store.set(DEVICE_NAMES.deviceMode(businessId), mode);
    return true;
  } catch {
    try {
      store.remove(modePinName(businessId));
      store.remove(DEVICE_NAMES.deviceMode(businessId));
    } catch {
      // Nothing more to take back.
    }
    return false;
  }
}

/** Whether the PIN is the one set for this device; false where none is set. */
export async function pinMatches(
  store: DeviceStore,
  device: Device,
  businessId: Id,
  pin: string,
): Promise<boolean> {
  let stored: string | undefined;
  try {
    stored = store.get(modePinName(businessId));
  } catch {
    return false;
  }
  const at = stored?.indexOf(':') ?? -1;
  if (stored === undefined || at < 1 || pinProblem(pin) !== undefined) {
    return false;
  }
  return (await hashOf(device, stored.slice(0, at), pin)) === stored.slice(at + 1);
}

/**
 * Leaves the mode: only with the right PIN, and then the PIN is forgotten. Every try is counted
 * before the PIN is checked, so a device that refuses to store the count checks nothing; while a
 * wait runs, no PIN is checked at all. `now` is the instant in milliseconds.
 */
export async function leaveMode(
  store: DeviceStore,
  device: Device,
  businessId: Id,
  pin: string,
  now: number,
): Promise<LeaveResult> {
  let failures: number;
  let until: number;
  try {
    const tries = readTries(store, businessId);
    if (tries.until > now) {
      return { left: false, waitMs: tries.until - now };
    }
    failures = tries.failures + 1;
    until = failures < FREE_TRIES ? 0 : now + waitAfter(failures);
    store.set(modeTriesName(businessId), `${failures}:${until}`);
  } catch {
    return { left: false, waitMs: 0 };
  }
  if (!(await pinMatches(store, device, businessId, pin))) {
    return { left: false, waitMs: until - now > 0 ? until - now : 0 };
  }
  try {
    store.remove(DEVICE_NAMES.deviceMode(businessId));
    store.remove(modePinName(businessId));
    store.remove(modeTriesName(businessId));
  } catch {
    return { left: false, waitMs: 0 };
  }
  return { left: true, waitMs: 0 };
}

/** Takes the mode and its PIN away without asking (the business is deleted from this device). */
export function forgetMode(store: DeviceStore, businessId: Id): void {
  try {
    store.remove(DEVICE_NAMES.deviceMode(businessId));
    store.remove(modePinName(businessId));
    store.remove(modeTriesName(businessId));
  } catch {
    // The device refused: a mode of a business that is gone does no harm.
  }
}
