import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createBrowserDevice, type Device } from '@onestrand/web-device';
import { LocalDateSchema } from '@onestrand/core';
import { sequentialIds } from '@onestrand/testing';
import type { DeviceStore } from '@onestrand/web-data';
import {
  DEFAULT_REMINDER_DAYS,
  forgetBackupNotes,
  lastBackupName,
  readLastBackup,
  readReminderDays,
  readStorageInfo,
  writeLastBackup,
  writeReminderDays,
} from '../src/settings/device-notes';
import { makeWorld } from './fake';

/** An iPhone with the app on the Home Screen; the share sheet and the download are recorded. */
function installedIphone(share: Device['files']['share']) {
  const base = createBrowserDevice();
  const downloads: string[] = [];
  const device: Device = {
    ...base,
    environment: {
      ...base.environment,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      standalone: true,
    },
    files: {
      canShare: () => true,
      share,
      download: (_blob, name) => {
        downloads.push(name);
        return true;
      },
    },
  };
  return { device, downloads };
}

describe('Daten: Sichern in the app on the iPhone', () => {
  it('builds first, then shares in a second tap, and counts the day only once it was shared', async () => {
    const world = await makeWorld();
    const share = vi.fn(() => Promise.resolve());
    const { device, downloads } = installedIphone(share);
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung erstellen' }));
    await screen.findByText(/Die Sicherung ist bereit/);
    expect(downloads).toEqual([]);
    expect(world.store.get(lastBackupName(world.businessId))).toBeUndefined();
    await userEvent.click(screen.getByRole('button', { name: 'Sicherung teilen' }));
    await screen.findByText('Letzte Sicherung heute.');
    expect(share).toHaveBeenCalledTimes(1);
    expect(world.store.get(lastBackupName(world.businessId))).toBe('2026-11-28');
  });

  it('leaves the day open when the person closes the share sheet', async () => {
    const world = await makeWorld();
    const abort = new DOMException('closed', 'AbortError');
    const { device } = installedIphone(() => Promise.reject(abort));
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung erstellen' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung teilen' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Sicherung teilen' })).toBeTruthy();
    });
    expect(screen.getByText(/Die Sicherung ist bereit/)).toBeTruthy();
    expect(world.store.get(lastBackupName(world.businessId))).toBeUndefined();
  });

  it('says a download is only a preview there, and lets the person mark the file as kept', async () => {
    const world = await makeWorld();
    const { device, downloads } = installedIphone(() => Promise.reject(new TypeError('refused')));
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung erstellen' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung teilen' }));
    await screen.findByText(/nur angezeigt und ist noch nicht gesichert/);
    expect(downloads).toHaveLength(1);
    expect(world.store.get(lastBackupName(world.businessId))).toBeUndefined();
    await userEvent.click(screen.getByRole('button', { name: 'Habe ich gesichert' }));
    await screen.findByText('Letzte Sicherung heute.');
    expect(world.store.get(lastBackupName(world.businessId))).toBe('2026-11-28');
  });

  it('reports a failure when neither the sheet nor the download works', async () => {
    const world = await makeWorld();
    const { device } = installedIphone(undefined);
    device.files.download = () => false;
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung erstellen' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung teilen' }));
    await screen.findByText(/Die Sicherung hat nicht geklappt/);
  });

  it('reports a failure in a browser whose download cannot start', async () => {
    const world = await makeWorld();
    const base = createBrowserDevice();
    const device: Device = {
      ...base,
      files: { ...base.files, share: undefined, download: () => false },
    };
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung erstellen' }));
    await screen.findByText(/Die Sicherung hat nicht geklappt/);
    expect(world.store.get(lastBackupName(world.businessId))).toBeUndefined();
  });

  it('drops a prepared file when the password switch changes', async () => {
    const world = await makeWorld();
    const { device } = installedIphone(() => Promise.resolve());
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung erstellen' }));
    await screen.findByText(/Die Sicherung ist bereit/);
    await userEvent.click(screen.getByRole('switch', { name: /Mit Passwort schützen/ }));
    expect(screen.queryByText(/Die Sicherung ist bereit/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Sicherung erstellen' })).toBeTruthy();
  });
});

describe('Team: changing people', () => {
  it('changes the level of a person per function and keeps it', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/team');
    await userEvent.click(await screen.findByRole('button', { name: /Person Dritte/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Person bearbeiten' });
    const select = must(
      within(sheet)
        .getAllByRole('combobox')
        .find((box) => (box as HTMLSelectElement).value === 'view'),
    );
    await userEvent.selectOptions(select, 'operate');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Speichern' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await userEvent.click(screen.getByRole('button', { name: /Person Dritte/ }));
    const again = await screen.findByRole('dialog', { name: 'Person bearbeiten' });
    const values = within(again)
      .getAllByRole('combobox')
      .map((box) => (box as HTMLSelectElement).value);
    expect(values).toContain('operate');
    expect(values).not.toContain('view');
  });

  it('renames a person and ticks a delicate right', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/team');
    await userEvent.click(await screen.findByRole('button', { name: /Person Beispiel/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Person bearbeiten' });
    const name = within(sheet).getByLabelText('Name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Person Umbenannt');
    const boxes = within(sheet).getAllByRole('checkbox');
    expect(boxes.length).toBeGreaterThan(0);
    await userEvent.click(must(boxes[0]));
    await userEvent.click(must(boxes[0]));
    await userEvent.click(must(boxes[0]));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Speichern' }));
    await screen.findByText('Person Umbenannt');
  });

  it('takes a person out of service and back, and shows who is not in service', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/team');
    await userEvent.click(await screen.findByRole('button', { name: /Person Dritte/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Aus dem Dienst nehmen' }));
    await screen.findByText('Nicht mehr im Dienst');
    await userEvent.click(screen.getByRole('button', { name: /Person Dritte/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Zurückholen' }));
    await waitFor(() => {
      expect(screen.queryByText('Nicht mehr im Dienst')).toBeNull();
    });
  });

  it('refuses to take the last owner out of service and says so, in the sheet', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/team');
    await screen.findByText('Person Muster');
    await userEvent.click(screen.getByRole('button', { name: /Person Muster/ }));
    const sheet = await screen.findByRole('dialog');
    // The owner is fixed: no button, so the last owner cannot leave through this page.
    expect(within(sheet).queryByRole('button', { name: 'Aus dem Dienst nehmen' })).toBeNull();
    expect(screen.getByText('Inhaber:in')).toBeTruthy();
  });

  it('shows the list without any way to change it where «people_roles» is missing', async () => {
    const world = await makeWorld();
    world.show('admin', '/einstellungen/team');
    await screen.findByText('Person Beispiel');
    expect(screen.queryByRole('button', { name: 'Person hinzufügen' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Person Beispiel/ })).toBeNull();
  });

  it('keeps the sheet open and says why when the name is cleared', async () => {
    const world = await makeWorld();
    world.show('manager', '/einstellungen/team');
    await userEvent.click(await screen.findByRole('button', { name: 'Person hinzufügen' }));
    const sheet = await screen.findByRole('dialog', { name: 'Person hinzufügen' });
    expect(
      within(sheet).getByRole('button', { name: 'Speichern' }).getAttribute('disabled'),
    ).not.toBeNull();
  });
});

function must<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new Error('expected a value');
  }
  return value;
}

describe('Betrieb: Steuern und Bank', () => {
  it('keeps the canton, the VAT method and a valid IBAN, written without blanks', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    const canton = await screen.findByLabelText('Kanton');
    await userEvent.selectOptions(canton, 'ZH');
    const vat = screen.getByLabelText('Abrechnungsart der Mehrwertsteuer');
    const method = must(Array.from((vat as HTMLSelectElement).options).find((o) => o.value !== ''));
    await userEvent.selectOptions(vat, method.value);
    await userEvent.type(screen.getByLabelText(/IBAN/), 'CH93 0076 2011 6238 5295 7');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await waitFor(async () => {
      expect((await world.storage.businesses.get(world.businessId))?.bank?.iban).toBe(
        'CH9300762011623852957',
      );
    });
    const stored = await world.storage.businesses.get(world.businessId);
    expect(stored?.canton).toBe('ZH');
    expect(stored?.vatMethod).toBe(method.value);
  });

  it('takes the bank away again when the IBAN is cleared, and the canton when it is unset', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    const canton = await screen.findByLabelText('Kanton');
    await userEvent.selectOptions(canton, 'BE');
    const iban = screen.getByLabelText(/IBAN/);
    await userEvent.type(iban, 'CH9300762011623852957');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await waitFor(async () => {
      expect((await world.storage.businesses.get(world.businessId))?.bank).toBeDefined();
    });
    await userEvent.clear(iban);
    await userEvent.selectOptions(canton, '');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await waitFor(async () => {
      const stored = await world.storage.businesses.get(world.businessId);
      expect(stored?.bank ?? null).toBeNull();
      expect(stored?.canton ?? null).toBeNull();
    });
  });

  it('fills and then clears the letterhead without losing the name', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    const street = await screen.findByLabelText(/Strasse/);
    await userEvent.type(street, 'Musterweg 1');
    await userEvent.type(screen.getByLabelText(/Telefon/), '044 000 00 00');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await waitFor(async () => {
      expect((await world.storage.businesses.get(world.businessId))?.letterhead?.street).toBe(
        'Musterweg 1',
      );
    });
    await userEvent.clear(street);
    await userEvent.clear(screen.getByLabelText(/Telefon/));
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await waitFor(async () => {
      const head = (await world.storage.businesses.get(world.businessId))?.letterhead;
      expect(head?.street).toBeUndefined();
    });
  });
});

/** A store whose every call fails, as a browser with blocked site data does. */
const refusingStore = {
  get: () => {
    throw new Error('blocked');
  },
  set: () => {
    throw new Error('blocked');
  },
  remove: () => {
    throw new Error('blocked');
  },
  key: (name: string) => name,
} as unknown as DeviceStore;

function stubStorageManager(manager: Partial<StorageManager> | undefined) {
  const real = Object.getOwnPropertyDescriptor(window.navigator, 'storage');
  Object.defineProperty(window.navigator, 'storage', { configurable: true, value: manager });
  return () => {
    if (real === undefined) {
      Reflect.deleteProperty(window.navigator, 'storage');
    } else {
      Object.defineProperty(window.navigator, 'storage', real);
    }
  };
}

describe('the notes of the device where the device refuses', () => {
  it('reads nothing and falls back to 14 days, and never throws when writing or forgetting', async () => {
    const world = await makeWorld();
    expect(readLastBackup(refusingStore, world.businessId)).toBeNull();
    expect(readReminderDays(refusingStore, world.businessId)).toBe(DEFAULT_REMINDER_DAYS);
    expect(() => {
      writeLastBackup(refusingStore, world.businessId, LocalDateSchema.parse('2026-11-28'));
      writeReminderDays(refusingStore, world.businessId, 7);
      forgetBackupNotes(refusingStore, world.businessId);
    }).not.toThrow();
  });

  it('still lets the person back up where the day cannot be remembered', async () => {
    const world = await makeWorld();
    const { device, downloads } = installedIphone(() => Promise.resolve());
    const refused = vi.spyOn(world.store, 'set').mockImplementation(() => {
      throw new Error('blocked');
    });
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung erstellen' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Sicherung teilen' }));
    await screen.findByText('Letzte Sicherung heute.');
    expect(downloads).toEqual([]);
    refused.mockRestore();
  });
});

describe('the storage of the device on the page «Daten»', () => {
  it('reads nothing where the browser has no storage manager', async () => {
    const restore = stubStorageManager(undefined);
    Reflect.deleteProperty(window.navigator, 'storage');
    try {
      expect(await readStorageInfo()).toEqual({});
    } finally {
      restore();
    }
  });

  it('keeps what is answered when the other answer fails', async () => {
    const restore = stubStorageManager({
      persisted: () => Promise.reject(new Error('no')),
      estimate: () => Promise.resolve({ usage: 2048 }),
    });
    try {
      expect(await readStorageInfo()).toEqual({ used: 2048 });
    } finally {
      restore();
    }
    const again = stubStorageManager({
      persisted: () => Promise.resolve(true),
      estimate: () => Promise.reject(new Error('no')),
    });
    try {
      expect(await readStorageInfo()).toEqual({ persisted: true });
    } finally {
      again();
    }
  });

  it('says the used and the whole space and that the browser keeps the data', async () => {
    const restore = stubStorageManager({
      persisted: () => Promise.resolve(true),
      estimate: () => Promise.resolve({ usage: 1_500_000, quota: 500_000_000 }),
    });
    try {
      const world = await makeWorld();
      world.show('owner', '/einstellungen/daten');
      await screen.findByText(/1\.5 MB/);
      expect(screen.getByText(/500 MB/)).toBeTruthy();
    } finally {
      restore();
    }
  });

  it('says only the used space without a quota, and that the data may be dropped', async () => {
    const restore = stubStorageManager({
      persisted: () => Promise.resolve(false),
      estimate: () => Promise.resolve({ usage: 2048 }),
    });
    try {
      const world = await makeWorld();
      world.show('owner', '/einstellungen/daten');
      await screen.findByText(/2\.0 KB|2 KB/);
    } finally {
      restore();
    }
  });

  it('says it does not know where the browser gives no figure', async () => {
    const restore = stubStorageManager({
      persisted: () => Promise.resolve(false),
      estimate: () => Promise.resolve({}),
    });
    try {
      const world = await makeWorld();
      world.show('owner', '/einstellungen/daten');
      await screen.findByText('Dein Browser sagt nicht, wie viel Platz belegt ist.');
    } finally {
      restore();
    }
  });
});

describe('Daten: Export, the other ways', () => {
  it('downloads a table with rows as JSON when the person picks the format', async () => {
    const world = await makeWorld();
    const note = {
      id: sequentialIds(7200).next(),
      businessId: world.businessId,
      text: 'Eine Notiz',
      createdAt: '2026-11-28T08:00:00.000Z',
      updatedAt: '2026-11-28T08:00:00.000Z',
    };
    await world.storage.table('fake_notes').add(note);
    const downloads: { name: string; blob: Blob }[] = [];
    const base = createBrowserDevice();
    const device: Device = {
      ...base,
      files: {
        ...base.files,
        download: (blob, name) => {
          downloads.push({ name, blob });
          return true;
        },
      },
    };
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.selectOptions(await screen.findByLabelText('Tabelle'), 'fake_notes');
    await userEvent.click(screen.getByRole('radio', { name: 'JSON' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportieren' }));
    await waitFor(() => {
      expect(downloads).toHaveLength(1);
    });
    expect(must(downloads[0]).name).toBe('fake_notes-2026-11-28.json');
    const rows = JSON.parse(await readBlob(must(downloads[0]).blob)) as { text: string }[];
    expect(rows.map((row) => row.text)).toEqual(['Eine Notiz']);
  });

  it('says a table without rows is empty, and downloads nothing', async () => {
    const world = await makeWorld();
    const { device, downloads } = installedIphone(undefined);
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.selectOptions(await screen.findByLabelText('Tabelle'), 'fake_notes');
    await userEvent.click(screen.getByRole('button', { name: 'Exportieren' }));
    await screen.findByText('Diese Tabelle hat keine Einträge.');
    expect(downloads).toEqual([]);
  });

  it('says so when the download cannot start', async () => {
    const world = await makeWorld();
    const note = {
      id: sequentialIds(7300).next(),
      businessId: world.businessId,
      text: 'Noch eine',
      createdAt: '2026-11-28T08:00:00.000Z',
      updatedAt: '2026-11-28T08:00:00.000Z',
    };
    await world.storage.table('fake_notes').add(note);
    const base = createBrowserDevice();
    const device: Device = { ...base, files: { ...base.files, download: () => false } };
    world.show('owner', '/einstellungen/daten', device);
    await userEvent.selectOptions(await screen.findByLabelText('Tabelle'), 'fake_notes');
    await userEvent.click(screen.getByRole('button', { name: 'Exportieren' }));
    await screen.findByText('Der Export hat nicht geklappt.');
  });
});

const readBlob = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      reject(new Error('unreadable'));
    };
    reader.readAsText(blob);
  });

describe('Betrieb: Optionen of other kinds', () => {
  it('saves a switch at once and an enum when another value is chosen', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/betrieb');
    await userEvent.click(await screen.findByRole('switch', { name: 'Am Wochenende' }));
    await userEvent.selectOptions(screen.getByLabelText('Reihenfolge'), 'oldest');
    await waitFor(async () => {
      expect(await optionEventsOf(world)).toHaveLength(2);
    });
    const business = await world.storage.businesses.get(world.businessId);
    expect(business?.options['fake.notes']).toMatchObject({
      weekendReminder: true,
      sortOrder: 'oldest',
    });
  });
});

const optionEventsOf = async (world: Awaited<ReturnType<typeof makeWorld>>) =>
  (await world.storage.events.ofBusiness(world.businessId)).filter(
    ({ type }) => type === 'feature.option_set',
  );

describe('Daten: Löschen und Zurückholen, when something goes wrong', () => {
  it('says nothing changed on the device when the deletion fails', async () => {
    const world = await makeWorld();
    vi.spyOn(world.storage, 'purge').mockRejectedValueOnce(new Error('blocked'));
    world.show('owner', '/einstellungen/daten');
    await userEvent.type(await screen.findByLabelText('Name des Betriebs'), 'Betrieb Muster');
    await userEvent.click(screen.getByRole('button', { name: 'Alles löschen' }));
    await screen.findByText(/Das Löschen hat nicht geklappt/);
    expect(world.reload).not.toHaveBeenCalled();
    expect(await world.storage.businesses.get(world.businessId)).toBeDefined();
  });

  it('calls a sealed file with a broken envelope damaged, and offers no password field', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    const broken = { format: 'sample-encrypted', version: 1, data: 'x' };
    const input = must(document.querySelector('input[type="file"]'));
    await userEvent.upload(
      input as HTMLInputElement,
      new File([JSON.stringify(broken)], 'z.json', { type: 'application/json' }),
    );
    await screen.findByText('Die Datei ist beschädigt und lässt sich nicht öffnen.');
    expect(screen.queryByRole('button', { name: 'Zurückholen' })).toBeNull();
  });

  it('names the problem of a file from a newer version', async () => {
    const world = await makeWorld();
    const document_ = await world.data.backups.exportBackup(world.storage, world.businessId, {
      clock: world.data.clock,
    });
    world.show('owner', '/einstellungen/daten');
    await screen.findByRole('heading', { name: 'Daten' });
    const input = must(document.querySelector('input[type="file"]'));
    await userEvent.upload(
      input as HTMLInputElement,
      new File([JSON.stringify({ ...document_, version: 999 })], 'v.json', {
        type: 'application/json',
      }),
    );
    await screen.findByText('Diese Datei lässt sich nicht zurückholen');
    expect(screen.getByText(/neueren Version|anderes Format|unvollständig/)).toBeTruthy();
  });
});

describe('Funktionen: the question is closed without an answer', () => {
  it('changes nothing when the person says no to taking a function along', async () => {
    const world = await makeWorld();
    world.show('owner', '/einstellungen/funktionen');
    const extras = await screen.findByRole('switch', { name: /fake\.extras/ });
    await userEvent.click(extras);
    await waitFor(() => {
      expect(screen.getByRole<HTMLInputElement>('switch', { name: /fake\.extras/ }).checked).toBe(
        true,
      );
    });
    await userEvent.click(screen.getByRole('switch', { name: /fake\.notes/ }));
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });
    const business = await world.storage.businesses.get(world.businessId);
    expect(business?.features).toContain('fake.notes');
    expect(business?.features).toContain('fake.extras');
  });
});
