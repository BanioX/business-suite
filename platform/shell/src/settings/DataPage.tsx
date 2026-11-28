import { useEffect, useState } from 'react';
import { Card, Notice, Section } from '@onestrand/ui';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import { BackupSection } from './BackupSection';
import { SettingsFrame } from './common';
import { DeleteSection } from './DeleteSection';
import { ExportSection } from './ExportSection';
import { formatBytes, readStorageInfo, type StorageInfo } from './device-notes';
import { RestoreSection } from './RestoreSection';

/** The storage of this device as a figure (SE-15): what the browser says, nothing else. */
function StorageSection() {
  const t = useShellTexts().data;
  const [info, setInfo] = useState<StorageInfo | null>(null);
  useEffect(() => {
    let current = true;
    void readStorageInfo().then((read) => {
      if (current) {
        setInfo(read);
      }
    });
    return () => {
      current = false;
    };
  }, []);
  return (
    <Section title={t.storageTitle} titleStyle="group">
      <Card>
        <div className="space-y-3">
          {info === null ? null : info.used === undefined ? (
            <p>{t.storageUnknown}</p>
          ) : (
            <p>
              {info.quota === undefined
                ? t.storageUsedOnly(formatBytes(info.used))
                : t.storageUsed(formatBytes(info.used), formatBytes(info.quota))}
            </p>
          )}
          {info?.persisted === undefined ? null : (
            <p className="text-muted">{info.persisted ? t.storageKept : t.storageNotKept}</p>
          )}
        </div>
      </Card>
    </Section>
  );
}

/**
 * «Daten»: back up, bring a backup back, export tables, delete everything on this device, and
 * the storage this device has left. Only for «verwalten» of the business functions (the route
 * and the row follow `SETTINGS_PAGES`). Without the tools of the edition nothing here can run.
 */
export function DataPage() {
  const t = useShellTexts().data;
  const { data } = useAppData();
  return (
    <SettingsFrame page="data">
      <p className="text-muted">{t.intro}</p>
      {data === undefined ? (
        <Notice tone="warn">{t.unavailable}</Notice>
      ) : (
        <>
          <BackupSection data={data} />
          <RestoreSection data={data} />
          <ExportSection data={data} />
          <DeleteSection data={data} />
        </>
      )}
      <StorageSection />
    </SettingsFrame>
  );
}
