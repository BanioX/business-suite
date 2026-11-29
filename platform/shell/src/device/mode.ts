import type { Id } from '@onestrand/core';
import { DEVICE_NAMES, type DeviceStore } from '@onestrand/web-data';
import { checksumOf, type Device } from '@onestrand/web-device';

/**
 * The mode of a device (P-06, P-09): a device dedicated to one page of one function, like a
 * counter. The mode is chosen from the register of the functions (`deviceModesFor`), kept on the
 * device per business (`mode:<id>`), and left only with a PIN. The PIN is never stored: only a
 * salted hash (`modepin:<id>` as `salt:hash`), on the device and in no backup (row SE-17). It
 * keeps a customer from the other pages of a shared device; it is no lock against a person who
 * has the device in their hands (that is the app lock, not built yet).
 */
export const NORMAL_MODE = 'normal';
export const MIN_PIN_LENGTH = 4;
export const MAX_PIN_LENGTH = 12;

export const modePinName = (businessId: Id): string => `modepin:${businessId}`;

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

/** Leaves the mode: only with the right PIN, and then the PIN is forgotten. Returns whether it left. */
export async function leaveMode(
  store: DeviceStore,
  device: Device,
  businessId: Id,
  pin: string,
): Promise<boolean> {
  if (!(await pinMatches(store, device, businessId, pin))) {
    return false;
  }
  try {
    store.remove(DEVICE_NAMES.deviceMode(businessId));
    store.remove(modePinName(businessId));
  } catch {
    return false;
  }
  return true;
}

/** Takes the mode and its PIN away without asking (the business is deleted from this device). */
export function forgetMode(store: DeviceStore, businessId: Id): void {
  try {
    store.remove(DEVICE_NAMES.deviceMode(businessId));
    store.remove(modePinName(businessId));
  } catch {
    // The device refused: a mode of a business that is gone does no harm.
  }
}
