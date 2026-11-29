import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  WebDataError,
  type EditionData,
  type OpenEditionOptions,
  type openEditionData,
} from '@onestrand/web-data';
import { describe, expect, it, vi } from 'vitest';
import { EditionStart } from '../src';
import { makeWorld } from './fake';

type Open = typeof openEditionData;

async function start(open: Open, reload = vi.fn()) {
  const world = await makeWorld();
  const options = { ledger: [] } satisfies OpenEditionOptions;
  render(
    <EditionStart composed={world.composed} options={options} open={open} reload={reload}>
      {() => <p>App läuft</p>}
    </EditionStart>,
  );
  return reload;
}

describe('the start of the app', () => {
  it('shows the app once the data is open', async () => {
    await start(() => Promise.resolve({} as EditionData));
    await screen.findByText('App läuft');
  });

  it('says that another tab holds the app open, and goes on when it lets go', async () => {
    let release: (data: EditionData) => void = () => undefined;
    let blocked: () => void = () => undefined;
    await start((_composed, options) => {
      blocked = () => options.onBlocked?.();
      return new Promise((resolve) => {
        release = resolve;
      });
    });
    await screen.findByText('Daten werden geöffnet');
    blocked();
    await screen.findByRole('heading', { name: 'Ein anderes Fenster hält die App offen' });
    release({} as EditionData);
    await screen.findByText('App läuft');
  });

  it('asks for a reload when a new version was opened elsewhere', async () => {
    let changed: () => void = () => undefined;
    const reload = await start((_composed, options) => {
      changed = () => options.onVersionChange?.();
      return new Promise(() => undefined);
    });
    changed();
    await screen.findByRole('heading', { name: 'Es gibt eine neue Version' });
    await userEvent.click(screen.getByRole('button', { name: 'Neu laden' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('says that the data is newer than the app, and what to do when it does not open', async () => {
    await start(() => Promise.reject(new WebDataError('downgrade', 'newer')));
    await screen.findByRole('heading', { name: 'Die Daten sind neuer als diese App' });
  });

  it('names a way forward when the database does not open', async () => {
    await start(() => Promise.reject(new WebDataError('quota', 'full')));
    await screen.findByRole('heading', { name: 'Die Daten lassen sich nicht öffnen' });
    expect(screen.getByRole('button', { name: 'Neu laden' })).toBeTruthy();
  });
});
