// Origin: BanioX/Randen apps/web/src/features/settings/BackupSection.tsx @ e0f0907 — adapted: the file is built from the backup kit of the edition and handed over through the device port; the day and the reminder interval live in the store of the device
import { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { Button, Card, Notice, NumberField, Section, Switch, useToast } from '@onestrand/ui';
import { MIN_PASSWORD_LENGTH } from '@onestrand/storage';
import { isOwner } from '@onestrand/access';
import { RIGHT_SETTINGS } from '@onestrand/business';
import { daysBetween, type LocalDate } from '@onestrand/core';
import {
  downloadFile,
  fileHandedOver,
  isInstalledIos,
  shareOrDownload,
} from '@onestrand/web-device';
import { useDevice } from '@onestrand/web-device/web';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import type { DataTools } from '../data-tools';
import { useRight } from '../hooks';
import {
  MAX_REMINDER_DAYS,
  readLastBackup,
  readReminderDays,
  writeLastBackup,
  writeReminderDays,
} from './device-notes';
import { LockedSection } from './common';
import { holdsSensitiveData } from './ExportSection';
import { PasswordField } from './PasswordField';

/** What a new backup is protected with, or why not yet; null means there is nothing to say. */
export function passwordProblem(password: string, repeat: string): 'short' | 'mismatch' | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return 'short';
  }
  return repeat === password ? null : 'mismatch';
}

/**
 * The file of a backup: the whole business as JSON, checked once by the kit before it counts,
 * and put in an envelope with a password when the person asked for one. Nothing is written to
 * the device here; the file goes to the person (SE-13).
 */
export async function buildBackupFile(
  data: DataTools,
  businessId: Parameters<DataTools['backups']['exportBackup']>[1],
  today: LocalDate,
  password: string | null,
): Promise<File> {
  const document = await data.backups.exportBackup(data.storage, businessId, { clock: data.clock });
  const text = JSON.stringify(document, null, 2);
  const check = await data.backups.checkBackup(JSON.parse(text) as unknown);
  if (check.backup === undefined) {
    throw new Error('The backup would not come back');
  }
  let body = text;
  if (password !== null) {
    body = await data.cipher.encryptBackup(text, password);
    // The file only counts when it opens again with the same password and gives back the same text.
    const envelope = data.cipher.readEnvelope(JSON.parse(body) as unknown);
    if (envelope === 'invalid' || envelope === 'plain') {
      throw new Error('The sealed backup would not come back');
    }
    if ((await data.cipher.decryptBackup(envelope, password)) !== text) {
      throw new Error('The sealed backup would not come back');
    }
  }
  return new File([body], `${data.fileName}-${today}.json`, { type: 'application/json' });
}

/**
 * «Sichern»: one file with the whole business, with or without a password. In a browser one tap
 * downloads it; in the app installed on an iPhone or iPad the first tap builds it and a second
 * «Sicherung teilen» hands it to the share sheet, which needs a tap of its own. The day counts
 * as backed up only once the file was kept (`fileHandedOver`).
 */
export function BackupSection({ data }: { data: DataTools }) {
  const t = useShellTexts().data;
  const { access } = useAppData();
  const mayChange = useRight(RIGHT_SETTINGS);
  if (!mayChange) {
    return <LockedSection title={t.backupTitle} text={t.needSettings} />;
  }
  // A table names no delicate right (TD-155), so a file with sensitive data is for the owner alone.
  if (holdsSensitiveData(data.tables.tables) && !isOwner(access.profile)) {
    return <LockedSection title={t.backupTitle} text={t.backupNeedsOwner} />;
  }
  return <BackupForm data={data} />;
}

function BackupForm({ data }: { data: DataTools }) {
  const t = useShellTexts().data;
  const { today, businessId, device: store } = useAppData();
  const device = useDevice();
  const toast = useToast();
  const [installedIos] = useState(() => isInstalledIos(device.environment));
  const [last, setLast] = useState<LocalDate | null>(() => readLastBackup(store, businessId));
  const [days, setDays] = useState<number | null>(() => readReminderDays(store, businessId));
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const [prepared, setPrepared] = useState<File | null>(null);
  const [previewOnly, setPreviewOnly] = useState(false);

  const problem = protect ? passwordProblem(password, repeat) : null;
  const reminderDays = days ?? readReminderDays(store, businessId);
  const reminder = last === null || daysBetween(last, today) >= reminderDays;

  const lastText =
    last === null
      ? t.lastNever
      : daysBetween(last, today) <= 0
        ? t.lastToday
        : daysBetween(last, today) === 1
          ? t.lastYesterday
          : t.lastDays(daysBetween(last, today));

  const finish = (text: string) => {
    writeLastBackup(store, businessId, today);
    setLast(today);
    setPrepared(null);
    setPreviewOnly(false);
    setPassword('');
    setRepeat('');
    toast({ text, tone: 'ok' });
  };
  const forget = () => {
    setPrepared(null);
    setPreviewOnly(false);
    setFailure(null);
  };

  const build = () => {
    setBuilding(true);
    setFailure(null);
    buildBackupFile(data, businessId, today, protect ? password : null).then(
      (file) => {
        setBuilding(false);
        if (installedIos) {
          setPrepared(file);
        } else if (downloadFile(device, file, file.name)) {
          finish(t.downloaded);
        } else {
          setFailure(t.backupFailed);
        }
      },
      () => {
        setBuilding(false);
        setFailure(t.backupFailed);
      },
    );
  };

  const share = (file: File) => {
    // Called in the tap itself: the share sheet needs the tap.
    void shareOrDownload(device, file).then((outcome) => {
      if (fileHandedOver(outcome, installedIos)) {
        finish(outcome === 'shared' ? t.shared : t.downloaded);
      } else if (outcome === 'downloaded') {
        setPreviewOnly(true);
      } else if (outcome === 'failed') {
        setFailure(t.backupFailed);
      }
    });
  };

  return (
    <Section title={t.backupTitle} titleStyle="group">
      <Card>
        <div className="space-y-5">
          <p>{lastText}</p>
          {reminder ? (
            <Notice tone="warn">{last === null ? t.reminderNever : t.reminder}</Notice>
          ) : null}
          <NumberField
            label={t.reminderDays}
            hint={t.reminderDaysHint}
            suffix={t.reminderDaysSuffix}
            min={1}
            max={MAX_REMINDER_DAYS}
            value={days}
            onChange={(value) => {
              setDays(value);
              if (value !== null && value >= 1 && value <= MAX_REMINDER_DAYS) {
                writeReminderDays(store, businessId, value);
              }
            }}
          />
          <Switch
            label={t.protect}
            description={t.protectHint}
            checked={protect}
            disabled={building}
            onChange={(checked) => {
              setProtect(checked);
              forget();
            }}
          />
          {protect ? (
            <div className="space-y-5">
              <PasswordField
                label={t.password}
                value={password}
                disabled={building}
                hint={t.passwordHint(MIN_PASSWORD_LENGTH)}
                error={
                  password !== '' && problem === 'short'
                    ? t.passwordShort(MIN_PASSWORD_LENGTH)
                    : null
                }
                onChange={(value) => {
                  setPassword(value);
                  forget();
                }}
              />
              <PasswordField
                label={t.passwordRepeat}
                value={repeat}
                disabled={building}
                error={repeat !== '' && repeat !== password ? t.passwordMismatch : null}
                onChange={(value) => {
                  setRepeat(value);
                  forget();
                }}
              />
            </div>
          ) : null}
          {failure === null ? null : <Notice tone="bad">{failure}</Notice>}
          {prepared === null ? null : previewOnly ? (
            <Notice
              tone="warn"
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    finish(t.markedSaved);
                  }}
                >
                  {t.markSaved}
                </Button>
              }
            >
              {t.previewOnly}
            </Notice>
          ) : (
            <Notice tone="ok">{t.prepared}</Notice>
          )}
          {prepared === null ? (
            <Button icon={Download} busy={building} disabled={problem !== null} onClick={build}>
              {t.backupAction}
            </Button>
          ) : (
            <Button
              icon={Share}
              onClick={() => {
                share(prepared);
              }}
            >
              {t.shareAction}
            </Button>
          )}
          {building ? (
            <p role="status" className="text-muted">
              {t.building}
            </p>
          ) : null}
        </div>
      </Card>
    </Section>
  );
}
