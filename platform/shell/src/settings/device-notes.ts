import { LocalDateSchema, type Id, type LocalDate } from '@onestrand/core';
import type { DeviceStore } from '@onestrand/web-data';

/**
 * What the page «Daten» remembers on this device (row SE-16, never in a backup): the day of the
 * last backup and after how many days the app reminds, calmly. Both are kept per business: a
 * device that holds two businesses does not mix their days, and «delete» takes them away.
 */
export const LAST_BACKUP_NAME = 'backup.last';
export const REMINDER_DAYS_NAME = 'backup.reminder';
export const DEFAULT_REMINDER_DAYS = 14;
export const MAX_REMINDER_DAYS = 365;

/** The key of a note of this business in the store of the device. */
export const lastBackupName = (businessId: Id): string => `${LAST_BACKUP_NAME}:${businessId}`;
export const reminderDaysName = (businessId: Id): string => `${REMINDER_DAYS_NAME}:${businessId}`;

/** The day of the last backup, or nothing where there was none or the device keeps nothing. */
export function readLastBackup(store: DeviceStore, businessId: Id): LocalDate | null {
  try {
    const parsed = LocalDateSchema.safeParse(store.get(lastBackupName(businessId)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeLastBackup(store: DeviceStore, businessId: Id, day: LocalDate): void {
  try {
    store.set(lastBackupName(businessId), day);
  } catch {
    // Without storage the next visit reminds again; the backup itself is saved.
  }
}

/** The number of days after which the reminder shows; 14 where nothing sensible is stored. */
export function readReminderDays(store: DeviceStore, businessId: Id): number {
  try {
    const value = Number(store.get(reminderDaysName(businessId)));
    return Number.isInteger(value) && value >= 1 && value <= MAX_REMINDER_DAYS
      ? value
      : DEFAULT_REMINDER_DAYS;
  } catch {
    return DEFAULT_REMINDER_DAYS;
  }
}

export function writeReminderDays(store: DeviceStore, businessId: Id, days: number): void {
  try {
    store.set(reminderDaysName(businessId), String(days));
  } catch {
    // The choice holds until the page closes.
  }
}

/** Takes both notes of a business away (the business is deleted from this device). */
export function forgetBackupNotes(store: DeviceStore, businessId: Id): void {
  try {
    store.remove(lastBackupName(businessId));
    store.remove(reminderDaysName(businessId));
  } catch {
    // The device refused: the notes of a business that is gone do no harm.
  }
}

/** What the browser tells about the storage of this device (no network). */
export interface StorageInfo {
  /** True when the browser keeps the data even when space runs low. */
  persisted?: boolean;
  used?: number;
  quota?: number;
}

/** Reads the figures of the storage of this device; whatever the browser does not answer stays out. */
export async function readStorageInfo(): Promise<StorageInfo> {
  if (!('storage' in window.navigator)) {
    return {};
  }
  const manager = window.navigator.storage;
  const info: StorageInfo = {};
  try {
    info.persisted = await manager.persisted();
  } catch {
    // Not every browser answers; the page then says nothing about it.
  }
  try {
    const estimate = await manager.estimate();
    if (estimate.usage !== undefined) {
      info.used = estimate.usage;
    }
    if (estimate.quota !== undefined) {
      info.quota = estimate.quota;
    }
  } catch {
    // No estimate, no figure.
  }
  return info;
}

/** A size for people: «12.4 MB». */
export function formatBytes(bytes: number): string {
  if (bytes < 1000) {
    return `${String(Math.round(bytes))} B`;
  }
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1000;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return `${value < 10 ? value.toFixed(1) : String(Math.round(value))} ${units[unit] ?? 'TB'}`;
}
