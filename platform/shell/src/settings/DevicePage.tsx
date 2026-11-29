import { useEffect, useState } from 'react';
import type { BusinessListing } from '@onestrand/business';
import { Button, Card, Notice, SelectField, Section } from '@onestrand/ui';
import { useAppData } from '../app-data';
import { useShellConfig } from '../config';
import { BusinessList, WhoList } from '../device/DeviceEntry';
import { BusinessSetup } from '../device/BusinessSetup';
import { rememberChoice, type DevicePerson } from '../device/directory';
import { useDeviceMode } from '../device/ModeGate';
import { MIN_PIN_LENGTH, pinProblem } from '../device/mode';
import { useRight } from '../hooks';
import { RIGHT_SETTINGS } from '@onestrand/business';
import { PasswordField } from './PasswordField';
import { SettingsFrame } from './common';

/** The mode of the device: only for a person with the right «Einstellungen», and only where the register offers a mode. */
function ModeSection() {
  const texts = useShellConfig().texts.device;
  const { catalogue } = useAppData();
  const allowed = useRight(RIGHT_SETTINGS);
  const api = useDeviceMode();
  const { offered } = api;
  const [mode, setMode] = useState('');
  const [pin, setPin] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const name = (id: string) =>
    ((catalogue.deviceModes as Record<string, unknown> | undefined)?.[id] as string | undefined) ??
    id;
  return (
    <Section title={texts.modeTitle} titleStyle="group" hint={texts.modeIntro}>
      {!allowed ? (
        <Notice tone="info">{texts.modeNeedsRight}</Notice>
      ) : offered.length === 0 ? (
        <Notice tone="info">{texts.modeNone}</Notice>
      ) : (
        <Card>
          <form
            noValidate
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const chosen = mode === '' ? offered[0] : mode;
              if (chosen === undefined) {
                return;
              }
              if (pinProblem(pin) !== undefined) {
                setProblem(texts.pinShort(MIN_PIN_LENGTH));
                return;
              }
              void api.enter(chosen, pin).then((entered) => {
                setDone(entered);
                setProblem(entered ? null : texts.pinShort(MIN_PIN_LENGTH));
              });
            }}
          >
            <SelectField
              label={texts.modeLabel}
              value={mode === '' ? (offered[0] ?? '') : mode}
              onChange={(value) => {
                setMode(value ?? '');
              }}
              options={offered.map((id) => ({ value: id, label: name(id) }))}
            />
            <PasswordField
              label={texts.pinLabel}
              hint={`${texts.pinHint(MIN_PIN_LENGTH)} ${texts.modeWhere}`}
              value={pin}
              onChange={(value) => {
                setPin(value);
                setProblem(null);
              }}
              error={problem}
              inputMode="numeric"
            />
            <Button type="submit">{texts.modeStart}</Button>
            {done ? <Notice tone="ok">{texts.modeSet}</Notice> : null}
          </form>
        </Card>
      )}
    </Section>
  );
}

/**
 * «Betrieb und Person»: the businesses on this device with a way to open one, a new one to set
 * up, «Wer bist du?» among the active people, and the mode of the device. Opening or choosing
 * writes the choice to the device and reloads the app (`onDeviceChange`), so no data of the
 * business before stays in memory. No password: a lock is the app lock's job.
 */
export function DevicePage() {
  const config = useShellConfig();
  const texts = config.texts;
  const { directory, onDeviceChange } = config;
  const { businessId, actor, device: store, features, catalogue } = useAppData();
  const [businesses, setBusinesses] = useState<readonly BusinessListing[] | undefined>(undefined);
  const [people, setPeople] = useState<readonly DevicePerson[] | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (directory === undefined) {
      return;
    }
    let current = true;
    Promise.all([directory.businesses(), directory.people(businessId)]).then(
      ([listed, active]) => {
        if (current) {
          setBusinesses(listed);
          setPeople(active);
        }
      },
      () => {
        if (current) {
          setFailed(true);
        }
      },
    );
    return () => {
      current = false;
    };
  }, [directory, businessId]);

  return (
    <SettingsFrame page="device">
      <p className="text-muted">{texts.device.intro}</p>
      {directory === undefined ? null : failed ? (
        <Notice tone="bad">{texts.device.whoFailed}</Notice>
      ) : adding && directory.create !== undefined ? (
        <BusinessSetup
          registry={features}
          catalogue={catalogue}
          onCancel={() => {
            setAdding(false);
          }}
          create={async (input) => {
            const made = await directory.create?.(input);
            if (made !== undefined) {
              rememberChoice(store, made);
              onDeviceChange();
            }
          }}
        />
      ) : (
        <>
          <Section title={texts.device.businessTitle} titleStyle="group">
            {businesses === undefined ? (
              <p role="status">{texts.device.loading}</p>
            ) : (
              <BusinessList
                businesses={businesses}
                current={businessId}
                onChoose={(business) => {
                  if (business.id !== businessId) {
                    rememberChoice(store, { businessId: business.id });
                    onDeviceChange();
                  }
                }}
              />
            )}
            {directory.create === undefined ? null : (
              <div className="mt-3">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setAdding(true);
                  }}
                >
                  {texts.device.addBusiness}
                </Button>
              </div>
            )}
          </Section>
          <Section title={texts.device.whoTitle} titleStyle="group">
            {people === undefined ? (
              <p role="status">{texts.device.loading}</p>
            ) : (
              <WhoList
                people={people}
                current={actor}
                onChoose={(person) => {
                  if (person.id !== actor) {
                    rememberChoice(store, { businessId, actor: person.id });
                    onDeviceChange();
                  }
                }}
              />
            )}
          </Section>
        </>
      )}
      <ModeSection />
    </SettingsFrame>
  );
}
