import { useEffect, useMemo, useState } from 'react';
import type { Id } from '@onestrand/core';
import { DEFAULT_CURRENCY } from '@onestrand/core';
import { createBackupCipher } from '@onestrand/storage';
import {
  DeviceEntry,
  EditionShell,
  EditionStart,
  createDeviceDirectory,
  rememberChoice,
  type DataTools,
} from '@onestrand/shell';
import { requestPersistentStorage, type EditionData } from '@onestrand/web-data';
import { createBrowserDevice } from '@onestrand/web-device';
import { edition, envelopeFormat, industriesWeb } from '../edition';
import ledger from '../schema-ledger.json';
import { accessLoader, composed, createBusiness, layOutDemo, runFor } from './open';
import { theme } from '../theme';

const APP_VERSION = '0.1.0';
const BACKUP_FILE = 'sicherung';

/** Whether the address asks for the demo business (`?demo`). */
function wantsDemo(): boolean {
  return new URLSearchParams(window.location.search).has('demo');
}

interface OpenProps {
  readonly data: EditionData;
  readonly businessId: Id;
  readonly actor: Id;
  readonly directory: ReturnType<typeof createDeviceDirectory>;
  readonly device: ReturnType<typeof createBrowserDevice>;
}

/** One business, one person: the edition started for them, and the shell on top of it. */
function Open({ data, businessId, actor, directory, device }: OpenProps) {
  const running = useMemo(() => runFor(data, actor), [data, actor]);
  const tools = useMemo<DataTools>(
    () => ({
      storage: data.storage,
      backups: running.backups,
      cipher: createBackupCipher({ crypto: globalThis.crypto, format: envelopeFormat }),
      tables: composed.tables,
      clock: data.clock,
      fileName: BACKUP_FILE,
    }),
    [data, running],
  );
  const loadAccess = useMemo(
    () => accessLoader(data, businessId, actor),
    [data, businessId, actor],
  );
  return (
    <EditionShell
      businessId={businessId}
      actor={actor}
      currency={DEFAULT_CURRENCY}
      clock={data.clock}
      ids={data.ids}
      useCases={running.useCases}
      features={composed.features}
      catalogue={composed.catalogue}
      deviceStore={data.device}
      device={device}
      loadAccess={loadAccess}
      industries={industriesWeb}
      rights={composed.rights}
      data={tools}
      directory={directory}
      theme={theme}
      appName={edition.title}
      appVersion={APP_VERSION}
    />
  );
}

/** The app once the data is open: the demo if asked and the device is empty, then the choice of business and person. */
function Running({ data }: { data: EditionData }) {
  const [preparing, setPreparing] = useState(wantsDemo());
  useEffect(() => {
    void requestPersistentStorage();
  }, []);
  useEffect(() => {
    if (!preparing) {
      return;
    }
    let current = true;
    const done = () => {
      if (current) {
        setPreparing(false);
      }
    };
    createDeviceDirectory(data.storage)
      .businesses()
      .then(async (businesses) => {
        if (businesses.length === 0) {
          rememberChoice(data.device, await layOutDemo(data));
        }
      })
      .then(done, done);
    return () => {
      current = false;
    };
  }, [preparing, data]);
  const directory = useMemo(
    () => createDeviceDirectory(data.storage, (input) => createBusiness(data, input)),
    [data],
  );
  const device = useMemo(() => createBrowserDevice(), []);
  if (preparing) {
    return null;
  }
  return (
    <DeviceEntry
      store={data.device}
      directory={directory}
      registry={composed.features}
      catalogue={composed.catalogue}
    >
      {({ businessId, actor }) => (
        <Open
          key={`${businessId}:${actor}`}
          data={data}
          businessId={businessId}
          actor={actor}
          directory={directory}
          device={device}
        />
      )}
    </DeviceEntry>
  );
}

/** «Onestrand CRM»: opens the data of the device, then runs the app. */
export function App() {
  return (
    <EditionStart composed={composed} options={{ ledger }}>
      {(data) => <Running data={data} />}
    </EditionStart>
  );
}
