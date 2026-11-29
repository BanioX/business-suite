// Origin: BanioX/Randen apps/web/src/features/settings/RestoreSection.tsx @ e0f0907 — adapted: the file is checked and replaced through the backup kit of the edition, the file comes through the picker of the device
import { useState } from 'react';
import { FileUp, RotateCcw } from 'lucide-react';
import { Button, Card, ConfirmDialog, Notice, Section, useToast } from '@onestrand/ui';
import { WrongPasswordError, type BackupCheck, type EncryptedBackup } from '@onestrand/storage';
import type { AnyTableRegistry } from '@onestrand/storage';
import { RIGHT_SETTINGS, type Business } from '@onestrand/business';
import { formatSwissDate, toLocalDate, type Id } from '@onestrand/core';
import { DEVICE_NAMES, type DeviceStore } from '@onestrand/web-data';
import { FilePickButton } from '@onestrand/web-device/web';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import type { DataTools } from '../data-tools';
import { useRight } from '../hooks';
import { LockedSection, tableLabel } from './common';
import { PasswordField } from './PasswordField';

type Check = BackupCheck<AnyTableRegistry, Business>;

/** Reloads the app so that everything reads the restored business (SE-14). */
export function reloadApp(data: DataTools): void {
  (
    data.reload ??
    (() => {
      window.location.reload();
    })
  )();
}

/** After the restore of another business: open it on the next start and let the person choose who they are. */
function rememberRestored(device: DeviceStore, restored: Id): void {
  try {
    device.set(DEVICE_NAMES.openBusiness, restored);
    device.remove(DEVICE_NAMES.actor(restored));
  } catch {
    // The device refused: the app asks which business to open at the next start.
  }
}

/**
 * «Zurückholen»: pick a file, open it with its password when it is protected, see what is in
 * it, then confirm. The file is checked as a whole and changes nothing; only the explicit
 * confirmation replaces the business on this device. A file with a problem is refused.
 */
export function RestoreSection({ data }: { data: DataTools }) {
  const t = useShellTexts().data;
  const mayChange = useRight(RIGHT_SETTINGS);
  if (!mayChange) {
    return <LockedSection title={t.restoreTitle} text={t.needSettings} />;
  }
  return <RestoreForm data={data} />;
}

function RestoreForm({ data }: { data: DataTools }) {
  const t = useShellTexts().data;
  const [sealed, setSealed] = useState<EncryptedBackup | null>(null);
  const [checked, setChecked] = useState<Check | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const check = async (json: unknown) => {
    try {
      setChecked(await data.backups.checkBackup(json));
    } catch {
      setError(t.readFailed);
    }
  };

  const pick = async (file: File) => {
    setError(null);
    setSealed(null);
    setChecked(null);
    setPassword('');
    let json: unknown;
    try {
      json = JSON.parse(await file.text()) as unknown;
    } catch {
      setError(t.notBackup);
      return;
    }
    const envelope = data.cipher.readEnvelope(json);
    if (envelope === 'invalid') {
      setError(t.damaged);
    } else if (envelope === 'plain') {
      await check(json);
    } else {
      setSealed(envelope);
    }
  };

  const open = async () => {
    if (sealed === null) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const text = await data.cipher.decryptBackup(sealed, password);
      setSealed(null);
      setPassword('');
      await check(JSON.parse(text) as unknown);
    } catch (failure) {
      setError(failure instanceof WrongPasswordError ? t.wrongPassword : t.damaged);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={t.restoreTitle} titleStyle="group">
      <Card>
        <div className="space-y-5">
          <p className="text-muted">{t.restoreIntro}</p>
          <div>
            <FilePickButton
              icon={FileUp}
              text={t.chooseFile}
              accept=".json,application/json"
              onFile={(file) => {
                void pick(file);
              }}
            />
          </div>
          {sealed === null ? null : (
            <div className="space-y-5">
              <Notice tone="info">{t.encrypted}</Notice>
              <PasswordField
                label={t.password}
                value={password}
                autoComplete="current-password"
                error={error}
                onChange={setPassword}
              />
              <Button
                variant="secondary"
                busy={busy}
                disabled={password === ''}
                onClick={() => {
                  void open();
                }}
              >
                {t.decrypt}
              </Button>
            </div>
          )}
          {error === null || sealed !== null ? null : <Notice tone="bad">{error}</Notice>}
          {checked === null ? null : <RestorePreview data={data} checked={checked} />}
        </div>
      </Card>
    </Section>
  );
}

/** What the file holds, what stops it, and the one button that replaces after a confirmation. */
function RestorePreview({ data, checked }: { data: DataTools; checked: Check }) {
  const t = useShellTexts().data;
  const toast = useToast();
  const { businessId, device, catalogue } = useAppData();
  const { preview, backup } = checked;
  const otherBusiness = preview.businessId !== undefined && preview.businessId !== businessId;
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const restore = () => {
    if (backup === undefined) {
      return;
    }
    setBusy(true);
    setError(null);
    data.backups.restoreBackup(data.storage, backup).then(
      () => {
        if (otherBusiness && preview.businessId !== undefined) {
          rememberRestored(device, preview.businessId);
        }
        toast({ text: t.restored, tone: 'ok' });
        reloadApp(data);
      },
      () => {
        setAsking(false);
        setBusy(false);
        setError(t.restoreFailed);
      },
    );
  };

  const day =
    preview.exportedAt === undefined ? '' : formatSwissDate(toLocalDate(preview.exportedAt));
  const problemText = (kind: string) =>
    kind === 'format' ? t.problemFormat : kind === 'version' ? t.problemVersion : t.problemOther;

  return (
    <div className="space-y-5">
      <h3 className="font-semibold">{t.previewTitle}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted">{t.previewBusiness}</dt>
        <dd className="font-medium">{preview.businessName ?? '–'}</dd>
        {day === '' ? null : (
          <>
            <dt className="text-muted">{t.previewSaved}</dt>
            <dd>{day}</dd>
          </>
        )}
        <dt className="text-muted">{t.previewRows}</dt>
        <dd>{preview.rows}</dd>
        <dt className="text-muted">{t.previewFiles}</dt>
        <dd>{preview.files}</dd>
      </dl>
      {otherBusiness ? (
        <Notice tone="warn">{t.previewOtherBusiness(preview.businessName ?? '')}</Notice>
      ) : null}
      {Object.keys(preview.counts).length === 0 ? null : (
        <details>
          <summary className="min-h-11 cursor-pointer py-2">{t.previewTables}</summary>
          <ul className="space-y-1 text-sm">
            {Object.entries(preview.counts).map(([table, count]) => (
              <li key={table}>{`${tableLabel(catalogue, table)}: ${String(count)}`}</li>
            ))}
          </ul>
        </details>
      )}
      {backup !== undefined && preview.importable ? (
        <>
          <Button
            variant="secondary"
            icon={RotateCcw}
            busy={busy}
            onClick={() => {
              setAsking(true);
            }}
          >
            {t.restoreAction}
          </Button>
          <ConfirmDialog
            open={asking}
            title={t.restoreConfirmTitle}
            text={
              otherBusiness
                ? t.restoreConfirmOther(preview.businessName ?? '', day, preview.rows)
                : t.restoreConfirmText(preview.businessName ?? '', day, preview.rows)
            }
            confirmLabel={otherBusiness ? t.restoreConfirmOtherAction : t.restoreConfirm}
            tone="danger"
            onConfirm={restore}
            onCancel={() => {
              setAsking(false);
            }}
          />
        </>
      ) : (
        <Notice tone="bad" title={t.previewProblems}>
          <ul className="list-disc space-y-1 pl-5">
            {(preview.problems.length === 0 ? [{ kind: 'other' }] : preview.problems).map(
              (problem, index) => (
                <li key={`${problem.kind}-${String(index)}`}>{problemText(problem.kind)}</li>
              ),
            )}
          </ul>
        </Notice>
      )}
      {error === null ? null : <Notice tone="bad">{error}</Notice>}
      {busy ? (
        <p role="status" className="text-muted">
          {t.restoring}
        </p>
      ) : null}
    </div>
  );
}
