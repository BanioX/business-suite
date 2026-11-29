import { describe, expect, it, vi } from 'vitest';
import { GUARD_MS, isStaleBuildError, mayReloadForUpdate, reloadForUpdate } from '../src';

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
};

describe('the reload for a new version', () => {
  it('knows the messages of a module that is gone', () => {
    expect(isStaleBuildError(new Error('Failed to fetch dynamically imported module: x'))).toBe(
      true,
    );
    expect(isStaleBuildError('Importing a module script failed.')).toBe(true);
    expect(isStaleBuildError(new Error('something else'))).toBe(false);
    expect(isStaleBuildError(42)).toBe(false);
  });

  it('reloads once and not again within the guard time', () => {
    const store = memory();
    const reload = vi.fn();
    expect(reloadForUpdate('k', store, 1_000_000, reload)).toBe(true);
    expect(reloadForUpdate('k', store, 1_000_000 + GUARD_MS - 1, reload)).toBe(false);
    expect(reloadForUpdate('k', store, 1_000_000 + GUARD_MS + 1, reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('does not reload without a storage or when it throws', () => {
    expect(mayReloadForUpdate('k', null)).toBe(false);
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => undefined,
    };
    expect(mayReloadForUpdate('k', broken)).toBe(false);
    const noWrite = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(reloadForUpdate('k', noWrite, 5_000_000, vi.fn())).toBe(false);
  });
});
