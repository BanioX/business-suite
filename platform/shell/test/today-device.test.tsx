import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryDeviceStore, DEVICE_NAMES } from '@onestrand/web-data';
import { describe, expect, it, vi } from 'vitest';
import {
  BusinessSetup,
  DeviceEntry,
  FREE_TRIES,
  ModeGate,
  ShellConfigProvider,
  enterMode,
  leaveMode,
  useDeviceMode,
  waitAfter,
  pinMatches,
  readMode,
  readStepsDismissed,
  resolveEntry,
  type DeviceDirectory,
} from '../src';
import { DeviceProvider } from '@onestrand/web-device/web';
import { makeWorld } from './fake';

describe('«Heute»', () => {
  it('shows the cards of the functions that are on, overdue first, and never a card of a function that is off', async () => {
    const world = await makeWorld();
    world.show('owner', '/');
    await screen.findByText('Karte überfällig');
    const text = screen.getByRole('main').textContent;
    expect(text.indexOf('Karte überfällig')).toBeLessThan(text.indexOf('Karte später'));
    expect(screen.queryByText('Karte aus')).toBeNull();
  });

  it('shows only the cards of a level the person reaches', async () => {
    const world = await makeWorld();
    world.show('staff', '/');
    await screen.findByText('Karte überfällig');
    expect(screen.queryByText('Karte Leitung')).toBeNull();
  });

  it('shows five figures of seven and never a sixth', async () => {
    const world = await makeWorld();
    world.show('owner', '/');
    await screen.findByText('Zahl 5');
    expect(screen.queryByText('Zahl 6')).toBeNull();
    expect(screen.queryByText('Zahl 7')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Wie steht es' })).toBeTruthy();
  });

  it('offers the first steps to the person who manages, hides them for good after «Ausblenden»', async () => {
    const world = await makeWorld();
    const view = world.show('owner', '/');
    await screen.findByRole('heading', { name: 'Erste Schritte' });
    expect(screen.getByRole('link', { name: /Angaben zum Betrieb ergänzen/ })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Ausblenden' }));
    expect(screen.queryByRole('heading', { name: 'Erste Schritte' })).toBeNull();
    expect(readStepsDismissed(world.store, world.businessId)).toBe(true);
    view.unmount();
    world.show('owner', '/');
    await screen.findByText('Karte überfällig');
    expect(screen.queryByRole('heading', { name: 'Erste Schritte' })).toBeNull();
  });

  it('gives the first steps to nobody who may not manage', async () => {
    const world = await makeWorld();
    world.show('staff', '/');
    await screen.findByText('Karte überfällig');
    expect(screen.queryByRole('heading', { name: 'Erste Schritte' })).toBeNull();
  });
});

describe('setting up a business', () => {
  it('asks name, kind, the question of the kind, the extent and the owner, then creates', async () => {
    const world = await makeWorld();
    const create = vi.fn().mockResolvedValue(undefined);
    render(
      <BusinessSetup
        registry={world.composed.features}
        catalogue={world.composed.catalogue}
        create={create}
      />,
    );
    await userEvent.type(screen.getByLabelText(/Name des Betriebs/), 'Betrieb Neu');
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Büro' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Ja' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.getByRole('radio', { name: 'Üblich' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.type(screen.getByLabelText(/Dein Name/), 'Person Neu');
    await userEvent.click(screen.getByRole('button', { name: 'Betrieb anlegen' }));
    await waitFor(() => {
      expect(create).toHaveBeenCalledOnce();
    });
    const input = create.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(input).toMatchObject({
      name: 'Betrieb Neu',
      ownerName: 'Person Neu',
      kinds: ['fake.office'],
      industries: ['fake'],
    });
    expect(input.features).toEqual(expect.arrayContaining(['fake.notes', 'fake.extras']));
  });

  it('does not go on without an answer, and a failed create says so and leaves the screen', async () => {
    const world = await makeWorld();
    const create = vi.fn().mockRejectedValue(new Error('x'));
    render(
      <BusinessSetup
        registry={world.composed.features}
        catalogue={world.composed.catalogue}
        create={create}
      />,
    );
    expect(screen.getByRole('button', { name: 'Weiter' }).hasAttribute('disabled')).toBe(true);
    await userEvent.type(screen.getByLabelText(/Name des Betriebs/), 'B');
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Büro' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Nein' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.type(screen.getByLabelText(/Dein Name/), 'P');
    await userEvent.click(screen.getByRole('button', { name: 'Betrieb anlegen' }));
    await screen.findByText(/Das Anlegen hat nicht geklappt/);
  });
});

describe('the start of the device', () => {
  const stub = (
    businesses: { id: string; name: string }[],
    people: { id: string; name: string }[] = [],
  ): DeviceDirectory => ({
    businesses: () => Promise.resolve(businesses as never),
    people: () => Promise.resolve(people as never),
  });

  it('sets up a first business where there is none', async () => {
    expect(await resolveEntry(createMemoryDeviceStore('sample:'), stub([]))).toEqual({
      step: 'setup',
    });
  });

  it('asks which business where several are here and none is open, and never guesses', async () => {
    const state = await resolveEntry(
      createMemoryDeviceStore('sample:'),
      stub([
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ]),
    );
    expect(state.step).toBe('business');
  });

  it('asks «Wer bist du?» where nobody is chosen or the chosen one left the service', async () => {
    const store = createMemoryDeviceStore('sample:');
    store.set(DEVICE_NAMES.openBusiness, 'a');
    store.set(DEVICE_NAMES.actor('a' as never), 'gone');
    const state = await resolveEntry(
      store,
      stub([{ id: 'a', name: 'A' }], [{ id: 'p', name: 'P' }]),
    );
    expect(state.step).toBe('who');
  });

  it('starts the app with the remembered person', async () => {
    const store = createMemoryDeviceStore('sample:');
    store.set(DEVICE_NAMES.openBusiness, 'a');
    store.set(DEVICE_NAMES.actor('a' as never), 'p');
    const state = await resolveEntry(
      store,
      stub([{ id: 'a', name: 'A' }], [{ id: 'p', name: 'P' }]),
    );
    expect(state).toEqual({ step: 'ready', businessId: 'a', actor: 'p' });
  });

  it('shows «Wer bist du?», remembers the choice and hands it to the app', async () => {
    const world = await makeWorld();
    const store = createMemoryDeviceStore('sample:');
    store.set(DEVICE_NAMES.openBusiness, world.businessId);
    const app = vi.fn(() => <p>App läuft</p>);
    render(
      <DeviceEntry
        store={store}
        directory={world.directory}
        registry={world.composed.features}
        catalogue={world.composed.catalogue}
      >
        {app}
      </DeviceEntry>,
    );
    await screen.findByRole('heading', { name: 'Wer bist du?' });
    await userEvent.click(screen.getByRole('button', { name: /Person Beispiel/ }));
    await screen.findByText('App läuft');
    expect(app).toHaveBeenLastCalledWith({ businessId: world.businessId, actor: world.staffId });
    expect(store.get(DEVICE_NAMES.actor(world.businessId))).toBe(world.staffId);
  });

  it('sets up the first business on an empty device, remembers it and opens the app', async () => {
    const world = await makeWorld();
    let created = false;
    const directory: DeviceDirectory = {
      businesses: () => (created ? world.directory.businesses() : Promise.resolve([])),
      people: (id) => world.directory.people(id),
      create: async (input) => {
        const made = await world.directory.create?.(input);
        if (made === undefined) {
          throw new Error('no create');
        }
        created = true;
        return made;
      },
    };
    const store = createMemoryDeviceStore('sample:');
    const app = vi.fn(() => <p>App läuft</p>);
    render(
      <DeviceEntry
        store={store}
        directory={directory}
        registry={world.composed.features}
        catalogue={world.composed.catalogue}
      >
        {app}
      </DeviceEntry>,
    );
    await userEvent.type(await screen.findByLabelText(/Name des Betriebs/), 'Betrieb Neu');
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Büro' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Ja' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    await userEvent.type(screen.getByLabelText(/Dein Name/), 'Person Neu');
    await userEvent.click(screen.getByRole('button', { name: 'Betrieb anlegen' }));
    await screen.findByText('App läuft');
    const choice = app.mock.calls.at(-1) as unknown as [{ businessId: string; actor: string }];
    expect(store.get(DEVICE_NAMES.openBusiness)).toBe(choice[0].businessId);
    expect(store.get(DEVICE_NAMES.actor(choice[0].businessId as never))).toBe(choice[0].actor);
  });

  it('says that this device cannot set up a business where the edition gives no way', async () => {
    const world = await makeWorld();
    render(
      <DeviceEntry
        store={createMemoryDeviceStore('sample:')}
        directory={{ businesses: () => Promise.resolve([]), people: () => Promise.resolve([]) }}
        registry={world.composed.features}
        catalogue={world.composed.catalogue}
      >
        {() => null}
      </DeviceEntry>,
    );
    await screen.findByText(/kann hier keinen Betrieb anlegen/);
  });
});

describe('«Betrieb und Person»', () => {
  it('lists the businesses with the open one marked and the active people', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/geraet');
    await screen.findByText('Geöffnet');
    expect(screen.getByRole('button', { name: /Betrieb Muster/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Person Beispiel/ })).toBeTruthy();
  });

  it('chooses another person and starts the app again; the same person changes nothing', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/geraet');
    await userEvent.click(await screen.findByRole('button', { name: /Person Muster/ }));
    expect(world.onDeviceChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /Person Beispiel/ }));
    expect(world.onDeviceChange).toHaveBeenCalledOnce();
    expect(world.store.get(DEVICE_NAMES.actor(world.businessId))).toBe(world.staffId);
  });

  it('is reachable from «Mehr» and the settings', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen');
    expect(await screen.findByRole('link', { name: /Betrieb und Person/ })).toBeTruthy();
  });
});

describe('more of «Betrieb und Person» and the start', () => {
  it('opens the setup from the page and goes back with «Abbrechen»', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/geraet');
    await userEvent.click(await screen.findByRole('button', { name: 'Neuen Betrieb einrichten' }));
    await screen.findByLabelText(/Name des Betriebs/);
    await userEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));
    await screen.findByText('Geöffnet');
  });

  it('opens another business of the device and starts the app again', async () => {
    const world = await makeWorld();
    const other = { id: 'other-business', name: 'Zweiter Betrieb' };
    const directory: DeviceDirectory = {
      businesses: () =>
        Promise.resolve([{ id: world.businessId, name: 'Betrieb Muster' }, other] as never),
      people: (id) => world.directory.people(id),
    };
    world.show('owner', '/einstellungen/geraet', undefined, { directory });
    await userEvent.click(await screen.findByRole('button', { name: /Zweiter Betrieb/ }));
    expect(world.onDeviceChange).toHaveBeenCalledOnce();
    expect(world.store.get(DEVICE_NAMES.openBusiness)).toBe('other-business');
  });

  it('asks which business at the start and remembers the choice', async () => {
    const world = await makeWorld();
    const store = createMemoryDeviceStore('sample:');
    const directory: DeviceDirectory = {
      businesses: () =>
        Promise.resolve([
          { id: world.businessId, name: 'Betrieb Muster' },
          { id: 'other-business', name: 'Zweiter Betrieb' },
        ] as never),
      people: (id) => world.directory.people(id),
    };
    render(
      <DeviceEntry
        store={store}
        directory={directory}
        registry={world.composed.features}
        catalogue={world.composed.catalogue}
      >
        {() => <p>App läuft</p>}
      </DeviceEntry>,
    );
    await screen.findByRole('heading', { name: 'Welcher Betrieb?' });
    await userEvent.click(screen.getByRole('button', { name: /Betrieb Muster/ }));
    await screen.findByRole('heading', { name: 'Wer bist du?' });
    expect(store.get(DEVICE_NAMES.openBusiness)).toBe(world.businessId);
  });
});

describe('the mode of a device', () => {
  it('shows nothing of the mode to a person without «Einstellungen»', async () => {
    const world = await makeWorld();
    world.show('staff', '/einstellungen/geraet');
    await screen.findByText(/Dafür brauchst du das Recht «Einstellungen»/);
    expect(screen.queryByRole('button', { name: 'Gerät in diesen Modus setzen' })).toBeNull();
  });

  it('shows only the page of the mode and leaves it only with the right PIN', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/geraet');
    await userEvent.type(await screen.findByLabelText(/PIN zum Verlassen/), '1234');
    await userEvent.click(screen.getByRole('button', { name: 'Gerät in diesen Modus setzen' }));
    await screen.findByRole('heading', { name: 'Theke offen' });
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(world.store.get(DEVICE_NAMES.deviceMode(world.businessId))).toBe('fake.counter');
    expect(world.store.get(`modepin:${world.businessId}`)).not.toContain('1234');

    await userEvent.click(screen.getByRole('button', { name: 'Modus verlassen' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/PIN zum Verlassen/), '0000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Verlassen' }));
    await within(dialog).findByText('Die PIN stimmt nicht.');
    expect(screen.getByRole('heading', { name: 'Theke offen' })).toBeTruthy();
    expect(world.store.get(DEVICE_NAMES.deviceMode(world.businessId))).toBe('fake.counter');

    await userEvent.clear(within(dialog).getByLabelText(/PIN zum Verlassen/));
    await userEvent.type(within(dialog).getByLabelText(/PIN zum Verlassen/), '1234');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Verlassen' }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Theke offen' })).toBeNull();
    });
    expect(world.store.get(DEVICE_NAMES.deviceMode(world.businessId))).toBeUndefined();
    expect(world.store.get(`modepin:${world.businessId}`)).toBeUndefined();
  });

  it('keeps the rules of the PIN in the functions: no mode without a PIN, no leaving without the PIN', async () => {
    const world = await makeWorld();
    const { createBrowserDevice } = await import('@onestrand/web-device');
    const device = createBrowserDevice();
    const id = world.businessId;
    expect(await enterMode(world.store, device, id, 'fake.counter', '12', 's')).toBe(false);
    expect(await enterMode(world.store, device, id, 'normal', '1234', 's')).toBe(false);
    expect(readMode(world.store, id, ['fake.counter'])).toBe('normal');
    expect(await enterMode(world.store, device, id, 'fake.counter', '1234', 's')).toBe(true);
    expect(readMode(world.store, id, ['fake.counter'])).toBe('fake.counter');
    // A mode the register no longer offers is no mode.
    expect(readMode(world.store, id, [])).toBe('normal');
    expect(await pinMatches(world.store, device, id, '4321')).toBe(false);
    expect(await leaveMode(world.store, device, id, '4321', 0)).toEqual({ left: false, waitMs: 0 });
    expect(readMode(world.store, id, ['fake.counter'])).toBe('fake.counter');
    expect(await leaveMode(world.store, device, id, '1234', 0)).toEqual({ left: true, waitMs: 0 });
    expect(readMode(world.store, id, ['fake.counter'])).toBe('normal');
    // Without any PIN stored nothing matches.
    expect((await leaveMode(world.store, device, id, '1234', 0)).left).toBe(false);
  });

  it('makes the person wait after five wrong PINs, checks no PIN while the wait runs, and keeps the count over a reload', async () => {
    const world = await makeWorld();
    const { createBrowserDevice } = await import('@onestrand/web-device');
    const device = createBrowserDevice();
    const id = world.businessId;
    const minute = 60_000;
    expect(await enterMode(world.store, device, id, 'fake.counter', '1234', 's')).toBe(true);
    for (let tried = 1; tried < 5; tried += 1) {
      expect(await leaveMode(world.store, device, id, '0000', 0)).toEqual({
        left: false,
        waitMs: 0,
      });
    }
    // The fifth wrong PIN starts a wait of a minute.
    expect(await leaveMode(world.store, device, id, '0000', 0)).toEqual({
      left: false,
      waitMs: minute,
    });
    // Even the right PIN is not checked before the minute is over.
    expect(await leaveMode(world.store, device, id, '1234', minute - 1)).toEqual({
      left: false,
      waitMs: 1,
    });
    expect(readMode(world.store, id, ['fake.counter'])).toBe('fake.counter');
    // The next wrong one doubles the wait; the count lives on the device, not in the page.
    expect(await leaveMode(world.store, device, id, '0000', minute)).toEqual({
      left: false,
      waitMs: 2 * minute,
    });
    expect(world.store.get(`modetries:${id}`)).toBe(`6:${String(3 * minute)}`);
    expect(await leaveMode(world.store, device, id, '1234', 3 * minute)).toEqual({
      left: true,
      waitMs: 0,
    });
    expect(world.store.get(`modetries:${id}`)).toBeUndefined();
    expect([FREE_TRIES, waitAfter(4), waitAfter(5), waitAfter(7), waitAfter(40)]).toEqual([
      5,
      0,
      minute,
      4 * minute,
      15 * minute,
    ]);
  });

  it('checks no PIN where the device refuses to count the try', async () => {
    const world = await makeWorld();
    const { createBrowserDevice } = await import('@onestrand/web-device');
    const device = createBrowserDevice();
    const id = world.businessId;
    expect(await enterMode(world.store, device, id, 'fake.counter', '1234', 's')).toBe(true);
    const set = world.store.set.bind(world.store);
    world.store.set = (name: string, value: string) => {
      if (name.startsWith('modetries:')) {
        throw new Error('full');
      }
      set(name, value);
    };
    expect(await leaveMode(world.store, device, id, '1234', 0)).toEqual({ left: false, waitMs: 0 });
    expect(readMode(world.store, id, ['fake.counter'])).toBe('fake.counter');
  });

  it('says how long to wait in the sheet after five wrong PINs, and the wait holds after a reload', async () => {
    const world = await makeWorld();
    const { createBrowserDevice } = await import('@onestrand/web-device');
    world.clock.setNow('2026-11-28T10:00:00.000Z');
    expect(
      await enterMode(
        world.store,
        createBrowserDevice(),
        world.businessId,
        'fake.counter',
        '1234',
        's',
      ),
    ).toBe(true);
    const first = world.show('owner', '/');
    await userEvent.click(await screen.findByRole('button', { name: 'Modus verlassen' }));
    const dialog = await screen.findByRole('dialog');
    const field = within(dialog).getByLabelText(/PIN zum Verlassen/);
    for (let tried = 1; tried <= 5; tried += 1) {
      await userEvent.clear(field);
      await userEvent.type(field, '0000');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Verlassen' }));
      await within(dialog).findByText(
        tried < 5
          ? 'Die PIN stimmt nicht.'
          : 'Zu viele falsche Versuche. Versuch es in einer Minute wieder.',
      );
    }
    // A reload: the page starts anew, the count stays on the device.
    first.unmount();
    world.clock.setNow('2026-11-28T10:00:30.000Z');
    world.show('owner', '/');
    await userEvent.click(await screen.findByRole('button', { name: 'Modus verlassen' }));
    const sheet = await screen.findByRole('dialog');
    await userEvent.type(within(sheet).getByLabelText(/PIN zum Verlassen/), '1234');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Verlassen' }));
    await within(sheet).findByText('Zu viele falsche Versuche. Versuch es in einer Minute wieder.');
    expect(world.store.get(DEVICE_NAMES.deviceMode(world.businessId))).toBe('fake.counter');
  });

  it('never lets a page replace the PIN of a running mode', async () => {
    const world = await makeWorld();
    const { createBrowserDevice } = await import('@onestrand/web-device');
    expect(
      await enterMode(
        world.store,
        createBrowserDevice(),
        world.businessId,
        'fake.counter',
        '1234',
        's',
      ),
    ).toBe(true);
    let api: ReturnType<typeof useDeviceMode> | undefined;
    function Probe() {
      api = useDeviceMode();
      return null;
    }
    world.show('owner', '/', undefined, {
      industries: [{ ...world.web, deviceModes: { 'fake.counter': Probe } }],
    });
    await waitFor(() => {
      expect(api?.mode).toBe('fake.counter');
    });
    expect(await api?.enter('fake.counter', '9999')).toBe(false);
    expect((await api?.leave('9999'))?.left).toBe(false);
    expect((await api?.leave('1234'))?.left).toBe(true);
  });

  it('refuses a mode to a person without «Einstellungen», even when a page asks for it', async () => {
    const world = await makeWorld();
    const { createBrowserDevice } = await import('@onestrand/web-device');
    let api: ReturnType<typeof useDeviceMode> | undefined;
    function Probe() {
      api = useDeviceMode();
      return null;
    }
    world.within(
      'staff',
      <ShellConfigProvider config={{ industries: [world.web] }}>
        <DeviceProvider device={createBrowserDevice()}>
          <ModeGate>
            <Probe />
          </ModeGate>
        </DeviceProvider>
      </ShellConfigProvider>,
    );
    await waitFor(() => {
      expect(api?.offered).toContain('fake.counter');
    });
    expect(await api?.enter('fake.counter', '1234')).toBe(false);
    expect(world.store.get(DEVICE_NAMES.deviceMode(world.businessId))).toBeUndefined();
  });
});
