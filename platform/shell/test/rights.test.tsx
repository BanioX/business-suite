import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { shellMessages } from '../src';
import { makeWorld } from './fake';

const bar = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const labels = () =>
  within(bar())
    .getAllByRole('listitem')
    .map((item) => item.textContent);

describe('what the sheet «Erfassen» offers', () => {
  it('shows a viewer no action that needs operating, and says why nothing is there', async () => {
    const world = await makeWorld();
    world.show('viewer');
    await userEvent.click(await screen.findByRole('button', { name: 'Erfassen' }));
    const sheet = await screen.findByRole('dialog', { name: 'Erfassen' });
    expect(within(sheet).queryByRole('link', { name: 'Notiz erfassen' })).toBeNull();
    expect(within(sheet).getByText(shellMessages.capture.empty)).toBeTruthy();
  });

  it('closes when the chosen action is the address the person is on', async () => {
    const world = await makeWorld();
    world.show('owner', '/fake/notizen');
    await screen.findByText('Seite Notizen');
    await userEvent.click(screen.getByRole('button', { name: 'Erfassen' }));
    const sheet = await screen.findByRole('dialog', { name: 'Erfassen' });
    await userEvent.click(within(sheet).getByRole('link', { name: 'Notiz erfassen' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });
});

describe('the level of a route', () => {
  it('opens a page that needs «verwalten» for the owner and answers staff with the page for what is not there', async () => {
    const world = await makeWorld();
    world.show('staff', '/fake/verwalten');
    await screen.findByRole('heading', { name: 'Diese Seite gibt es nicht' });
    expect(screen.queryByText('Seite verwalten')).toBeNull();
  });

  it('lets the owner in', async () => {
    const world = await makeWorld();
    world.show('owner', '/fake/verwalten');
    await screen.findByText('Seite verwalten');
  });

  it('reads the rights again after a command: a person who gives up «verwalten» gets the bar of staff', async () => {
    const world = await makeWorld();
    world.show('manager', '/fake/abgeben');
    await screen.findByRole('button', { name: 'Verwalten abgeben' });
    expect(labels()).toEqual(['Heute', 'Aufträge', 'Erfassen', 'Kundschaft', 'Mehr']);
    await userEvent.click(screen.getByRole('button', { name: 'Verwalten abgeben' }));
    await waitFor(() => {
      expect(labels()).toEqual(['Heute', 'Einsätze', 'Erfassen', 'Stunden', 'Ich']);
    });
  });
});

describe('a route with a parameter', () => {
  it('hands the parameter to the page', async () => {
    const world = await makeWorld();
    world.show('owner', '/fake/notizen/42');
    await screen.findByText('Notiz 42');
  });
});

describe('the settings by right', () => {
  it('answers staff at Team with the page for what is not there, and leaves Über open', async () => {
    const world = await makeWorld();
    world.show('staff', '/einstellungen/team');
    await screen.findByRole('heading', { name: 'Diese Seite gibt es nicht' });
  });

  it('opens Über for staff', async () => {
    const world = await makeWorld();
    world.show('staff', '/einstellungen/ueber');
    await screen.findByRole('heading', { name: 'Über' });
  });

  it('lists for staff only the pages they may open, and for the office all seven', async () => {
    let world = await makeWorld();
    const view = world.show('staff', '/einstellungen');
    await screen.findByRole('heading', { name: 'Einstellungen' });
    const rows = () =>
      within(screen.getByRole('list', { name: 'Einstellungen' }))
        .getAllByRole('link')
        .map((link) => link.textContent);
    expect(rows()).toEqual(['Betrieb und Person', 'Über', 'Lizenzen von Drittanbietern']);
    view.unmount();
    world = await makeWorld();
    world.show('owner', '/einstellungen');
    await screen.findByRole('heading', { name: 'Einstellungen' });
    expect(rows()).toHaveLength(7);
  });
});

describe('a place of the other role', () => {
  it('answers staff at /mehr and the office at /ich with the page for what is not there', async () => {
    let world = await makeWorld();
    const view = world.show('staff', '/mehr');
    await screen.findByRole('heading', { name: 'Diese Seite gibt es nicht' });
    view.unmount();
    world = await makeWorld();
    world.show('owner', '/ich');
    await screen.findByRole('heading', { name: 'Diese Seite gibt es nicht' });
  });
});
