// Origin: BanioX/Randen apps/web/src/features/settings/DeleteSection.tsx @ e0f0907 — adapted: the business is removed through the storage of the edition after the typed name; the device forgets the open business
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button, Card, Notice, Section, TextField } from '@onestrand/ui';
import { DEVICE_NAMES } from '@onestrand/web-data';
import { RIGHT_SETTINGS, businessContract } from '@onestrand/business';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import type { DataTools } from '../data-tools';
import { useQuery, useRight } from '../hooks';
import { LockedSection } from './common';
import { forgetMode } from '../device/mode';
import { forgetBackupNotes } from './device-notes';
import { reloadApp } from './RestoreSection';

/** Whether what the person typed is the name of the business; blanks at the edges do not count. */
export function nameMatches(typed: string, name: string): boolean {
  return name.trim() !== '' && typed.trim() === name.trim();
}

/**
 * «Alles auf diesem Gerät löschen»: the one hard delete there is. The button stays off until the
 * person has typed the name of the business; a backup is offered first by the text above it.
 * Afterwards the device forgets which business was open and the app reloads (SE-14).
 */
export function DeleteSection({ data }: { data: DataTools }) {
  const t = useShellTexts().data;
  const mayChange = useRight(RIGHT_SETTINGS);
  if (!mayChange) {
    return <LockedSection title={t.deleteTitle} text={t.needSettings} />;
  }
  return <DeleteForm data={data} />;
}

function DeleteForm({ data }: { data: DataTools }) {
  const t = useShellTexts().data;
  const { businessId, device } = useAppData();
  const business = useQuery(businessContract['business.get'], {});
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = business?.business.name ?? '';
  const ready = nameMatches(typed, name);

  const remove = () => {
    if (!ready) {
      return;
    }
    setBusy(true);
    setError(null);
    data.storage.purge(businessId).then(
      () => {
        try {
          device.remove(DEVICE_NAMES.actor(businessId));
          device.remove(DEVICE_NAMES.deviceMode(businessId));
          device.remove(DEVICE_NAMES.openBusiness);
        } catch {
          // The device refused: the app asks again at the next start.
        }
        forgetBackupNotes(device, businessId);
        forgetMode(device, businessId);
        reloadApp(data);
      },
      () => {
        setBusy(false);
        setError(t.deleteFailed);
      },
    );
  };

  return (
    <Section title={t.deleteTitle} titleStyle="group">
      <Card>
        <div className="space-y-5">
          <p>{t.deleteIntro}</p>
          <Notice tone="warn">{t.deleteBackupFirst}</Notice>
          <TextField
            label={t.deleteConfirmField}
            hint={t.deleteTypeName(name)}
            value={typed}
            autoComplete="off"
            onChange={setTyped}
          />
          {error === null ? null : <Notice tone="bad">{error}</Notice>}
          <Button icon={Trash2} variant="danger" busy={busy} disabled={!ready} onClick={remove}>
            {t.deleteAction}
          </Button>
        </div>
      </Card>
    </Section>
  );
}
