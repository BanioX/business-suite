import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { createMemoryDeviceStore, type DeviceStore } from '@onestrand/web-data';
import { describe, expect, it, vi } from 'vitest';
import {
  RouteError,
  applyScheme,
  readDetailed,
  readScheme,
  useCommand,
  useQueryResult,
  useToday,
  writeDetailed,
  writeScheme,
} from '../src';
import { fakeContract, makeWorld } from './fake';

describe('the page for an error', () => {
  it('reloads once for a new version and says so', async () => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { reload },
    });
    const router = createMemoryRouter([
      {
        path: '/',
        loader: () => {
          throw new Error('Failed to fetch dynamically imported module: /x.js');
        },
        element: <p />,
        errorElement: <RouteError />,
      },
    ]);
    render(<RouterProvider router={router} />);
    await screen.findByText('Neue Version wird geladen');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('says what happened and what goes now for any other error', async () => {
    const router = createMemoryRouter([
      {
        path: '/',
        loader: () => {
          throw new Error('plain');
        },
        element: <p />,
        errorElement: <RouteError />,
      },
    ]);
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { name: 'Hier ist etwas schiefgegangen' });
    await userEvent.click(screen.getByRole('button', { name: 'Neu laden' }));
  });
});

describe('light and dark', () => {
  it('sets data-scheme on html and lets the device decide when nothing is chosen', () => {
    const root = document.createElement('html');
    applyScheme('dark', root);
    expect(root.getAttribute('data-scheme')).toBe('dark');
    applyScheme('light', root);
    expect(root.getAttribute('data-scheme')).toBe('light');
    applyScheme('device', root);
    expect(root.hasAttribute('data-scheme')).toBe(false);
  });

  it("keeps the choice on the device and reads it back; anything else is the device's own", () => {
    const store = createMemoryDeviceStore('sample:');
    const root = document.createElement('html');
    expect(readScheme(store)).toBe('device');
    writeScheme(store, 'dark', root);
    expect(readScheme(store)).toBe('dark');
    expect(store.key('view.scheme')).toBe('sample:view.scheme');
    writeScheme(store, 'device', root);
    expect(readScheme(store)).toBe('device');
    store.set('view.scheme', 'purple');
    expect(readScheme(store)).toBe('device');
  });

  it('survives a store that refuses', () => {
    const broken: DeviceStore = {
      ...createMemoryDeviceStore('x:'),
      get: () => {
        throw new Error('blocked');
      },
      set: () => {
        throw new Error('full');
      },
      remove: () => {
        throw new Error('full');
      },
    };
    const root = document.createElement('html');
    expect(readScheme(broken)).toBe('device');
    writeScheme(broken, 'dark', root);
    writeScheme(broken, 'device', root);
    expect(readDetailed(broken)).toBe(true);
    writeDetailed(broken, false);
  });
});

describe('the data of the app', () => {
  it('follows the day when the app comes back to the front', async () => {
    const world = await makeWorld();
    const Day = () => <p>{useToday()}</p>;
    world.within('owner', <Day />);
    await screen.findByText('2026-11-28');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await screen.findByText('2026-11-28');
  });

  it('says so when no use case answers an operation', async () => {
    const world = await makeWorld();
    const ghost = { ...fakeContract['fake.notes.list'], name: 'fake.ghost.list' };
    const Probe = () => {
      const result = useQueryResult(ghost, {});
      const run = useCommand();
      return (
        <button
          type="button"
          onClick={() => {
            run({ ...fakeContract['fake.notes.add'], name: 'fake.ghost.add' }, { text: 'x' }).catch(
              () => undefined,
            );
          }}
        >
          {result.status}
        </button>
      );
    };
    world.within('owner', <Probe />);
    await userEvent.click(await screen.findByRole('button', { name: 'error' }));
  });

  it('needs its provider', () => {
    expect(() => render(<AppDataProviderless />)).toThrow('AppDataProvider');
  });
});

function AppDataProviderless() {
  useToday();
  return null;
}
