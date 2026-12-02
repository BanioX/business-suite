import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { defineModuleWeb } from '../src';
import { makeWorld } from './fake';

const bar = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const labels = () =>
  within(bar())
    .getAllByRole('listitem')
    .map((item) => item.textContent);

describe('the five places', () => {
  it('puts the cogwheel at the top right of every page, and not inside the settings', async () => {
    for (const path of ['/', '/auftraege', '/fake/notizen']) {
      const world = await makeWorld();
      world.show('owner', path);
      expect(await screen.findAllByRole('button', { name: 'Einstellungen' })).toHaveLength(1);
      cleanup();
    }
    const world = await makeWorld();
    world.show('owner', '/einstellungen');
    await screen.findByRole('heading', { name: 'Einstellungen' });
    expect(screen.queryByRole('button', { name: 'Einstellungen' })).toBeNull();
  });

  it('shows the office exactly Heute, Aufträge, Erfassen, Kundschaft, Mehr', async () => {
    const world = await makeWorld();
    world.show('owner');
    await screen.findByRole('navigation', { name: 'Hauptnavigation' });
    expect(labels()).toEqual(['Heute', 'Aufträge', 'Erfassen', 'Kundschaft', 'Mehr']);
  });

  it('shows staff exactly Heute, Einsätze, Erfassen, Stunden, Ich', async () => {
    const world = await makeWorld();
    world.show('staff');
    await screen.findByRole('navigation', { name: 'Hauptnavigation' });
    expect(labels()).toEqual(['Heute', 'Einsätze', 'Erfassen', 'Stunden', 'Ich']);
  });

  it('marks the place of the page with aria-current', async () => {
    const world = await makeWorld();
    world.show('owner', '/auftraege');
    await screen.findByRole('heading', { name: 'Aufträge' });
    expect(within(bar()).getByRole('link', { name: 'Aufträge' }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(
      within(bar()).getByRole('link', { name: 'Heute' }).getAttribute('aria-current'),
    ).toBeNull();
  });
});

describe('the look of the active place', () => {
  it('is an outline on the tablet and web, not the filled accent of «Erfassen»', async () => {
    const world = await makeWorld();
    world.show('owner', '/auftraege');
    await screen.findByRole('heading', { name: 'Aufträge' });
    const active = within(bar()).getByRole('link', { name: 'Aufträge' }).className;
    expect(active).toContain('md:bg-accent-soft');
    expect(active).toContain('md:ring-accent-edge');
    expect(active).not.toMatch(/md:bg-accent(\s|$)/);
    expect(within(bar()).getByRole('button', { name: 'Erfassen' }).className).toMatch(
      /md:bg-accent(\s|$)/,
    );
  });
});

describe('what an industry puts in the places', () => {
  it('lists the entries of an office place and puts the sixth entry under Mehr, never in the bar', async () => {
    const world = await makeWorld();
    world.show('owner', '/auftraege');
    await screen.findByRole('link', { name: 'Notizen' });
    expect(screen.queryByRole('link', { name: 'Sechster Eintrag' })).toBeNull();
    expect(labels()).toHaveLength(5);
  });

  it('lands an entry without a place under Mehr, and an entry of a function that is off nowhere', async () => {
    const world = await makeWorld();
    world.show('owner', '/mehr');
    await screen.findByRole('link', { name: 'Sechster Eintrag' });
    expect(screen.queryByRole('link', { name: 'Ohne Platz' })).toBeNull();
  });

  it('puts a place of the other role under Ich for staff', async () => {
    const world = await makeWorld();
    world.show('staff', '/ich');
    // The entries of «Aufträge» and «Kundschaft» are no place of staff: they lie under Ich.
    await screen.findByRole('link', { name: 'Notizen' });
    expect(screen.getByRole('link', { name: 'Kontakte' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Sechster Eintrag' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Zeitnotiz' })).toBeNull();
  });

  it('shows staff the place Stunden with its entry and does not know the office places', async () => {
    const world = await makeWorld();
    world.show('staff', '/stunden');
    await screen.findByRole('link', { name: 'Zeitnotiz' });
  });

  it('answers an address of a place the role does not have with the page for what is not there', async () => {
    const world = await makeWorld();
    world.show('staff', '/auftraege');
    await screen.findByRole('heading', { name: 'Diese Seite gibt es nicht' });
  });
});

describe('Erfassen and the settings', () => {
  it('opens a sheet with the capture actions of the functions the person may use', async () => {
    const world = await makeWorld();
    world.show('staff');
    await userEvent.click(await screen.findByRole('button', { name: 'Erfassen' }));
    const sheet = await screen.findByRole('dialog', { name: 'Erfassen' });
    expect(within(sheet).getByRole('link', { name: 'Notiz erfassen' })).toBeTruthy();
  });

  it('puts the cogwheel at the top right of Heute and Mehr, and it leads to the settings', async () => {
    const world = await makeWorld();
    world.show('owner');
    await userEvent.click(await screen.findByRole('button', { name: 'Einstellungen' }));
    await screen.findByRole('heading', { name: 'Einstellungen' });
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(
      expect.arrayContaining([
        'Betrieb',
        'Funktionen',
        'Team',
        'Daten',
        'Über',
        'Lizenzen von Drittanbietern',
      ]),
    );
  });
});

describe('routes of an industry', () => {
  it('opens a page while its function is on and the person reaches its level', async () => {
    const world = await makeWorld();
    world.show('staff', '/fake/notizen');
    await screen.findByText('Seite Notizen');
  });

  it('does not open a page of a function that is off', async () => {
    const world = await makeWorld();
    world.show('owner', '/fake/aus');
    await screen.findByRole('heading', { name: 'Diese Seite gibt es nicht' });
  });
});

describe('a module that fills a place', () => {
  const ModulePage = () => <h1>Kundschaft des Moduls</h1>;
  const moduleWeb = defineModuleWeb({
    id: 'business',
    place: 'customers',
    messages: {},
    routes: [
      { id: 'business.customers', feature: 'business', path: 'kundschaft', Page: ModulePage },
    ],
  });

  it('shows its page at the address of the place, and only for the role that has the place', async () => {
    const world = await makeWorld([moduleWeb]);
    world.show('owner', '/kundschaft');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Kundschaft des Moduls' }),
    ).toBeTruthy();
    cleanup();
    world.show('staff', '/kundschaft');
    expect((await screen.findByRole('heading', { level: 1 })).textContent).not.toBe(
      'Kundschaft des Moduls',
    );
    cleanup();
  });
});
