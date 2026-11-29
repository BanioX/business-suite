import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { makeWorld } from './support';

describe('the journal of muster on the screen', () => {
  it('shows the list with the entries of the demo, newest first, to a person who may read the journal', async () => {
    const world = await makeWorld();
    world.show('owner', '/muster/eintraege');
    const list = await screen.findByRole('list', { name: 'Journal' });
    const rows = within(list).getAllByRole('link');
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Eintrag Beispiel'),
      expect.stringContaining('Eintrag Muster'),
    ]);
  });

  it('opens an entry by the parameter of the address and says when it is gone', async () => {
    const world = await makeWorld();
    const first = world.show('owner', '/muster/eintraege');
    const link = (await screen.findAllByRole('link', { name: /Eintrag Beispiel/ }))[0];
    expect(link?.getAttribute('href')).toMatch(/^\/muster\/eintraege\/.+/);
    first.unmount();
    world.show('owner', '/muster/eintraege/gibt-es-nicht');
    expect(await screen.findByText('Diesen Eintrag gibt es nicht mehr.')).toBeTruthy();
  });

  it('records an entry through the form of «＋ Erfassen» and lists it', async () => {
    const world = await makeWorld();
    world.show('owner', '/muster/eintraege/neu');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/Was geschah/), 'Eintrag Neu');
    await user.click(screen.getByRole('button', { name: 'Eintrag speichern' }));
    expect(await screen.findByText('Eintrag Neu')).toBeTruthy();
  });

  it('asks for what happened before it saves', async () => {
    const world = await makeWorld();
    world.show('owner', '/muster/eintraege/neu');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Eintrag speichern' }));
    expect(await screen.findByText('Schreib, was geschah.')).toBeTruthy();
  });

  it('puts the entries of today on the card of «Heute»', async () => {
    const world = await makeWorld();
    world.show('owner', '/');
    const card = await screen.findByRole('list', { name: 'Journal heute' });
    expect(within(card).getAllByRole('link')).toHaveLength(1);
    expect(within(card).getByText('Eintrag Beispiel')).toBeTruthy();
  });

  it('puts the section on «Heute» for a person who may record entries', async () => {
    const world = await makeWorld();
    world.show('staff', '/');
    expect(await screen.findByText('Halte fest, was heute im Betrieb geschah.')).toBeTruthy();
  });

  it('opens the document of an entry in the view before printing', async () => {
    const world = await makeWorld();
    world.show('owner', '/muster/eintraege');
    const user = userEvent.setup();
    const [link] = await screen.findAllByRole('link', { name: /Eintrag Beispiel/ });
    if (link === undefined) {
      throw new Error('The list has no entry');
    }
    await user.click(link);
    await user.click(await screen.findByRole('button', { name: 'Nachweis ansehen' }));
    expect(await screen.findByRole('button', { name: 'Drucken' })).toBeTruthy();
  });
});
