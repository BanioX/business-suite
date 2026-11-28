import { useState, type SubmitEvent } from 'react';
import {
  Button,
  Card,
  Notice,
  NumberField,
  Section,
  SelectField,
  Switch,
  TextField,
  useToast,
} from '@onestrand/ui';
import {
  CANTONS,
  RIGHT_SETTINGS,
  VAT_METHODS,
  businessContract,
  ibanProblem,
  normalizeIban,
  type Business,
  type Canton,
  type Letterhead,
  type VatMethod,
} from '@onestrand/business';
import type { FeatureOptionDefinition } from '@onestrand/features';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import { useCommand, useErrorText, useQuery, useRight } from '../hooks';
import { SettingsFrame, catalogueText } from './common';

/** Text of a field as it is typed; blank means nothing was said. */
function trimmed(text: string): string | undefined {
  const value = text.trim();
  return value === '' ? undefined : value;
}

/** The letterhead as the form wants it: the old one with every field of the form set or taken away. */
export function letterheadOf(
  old: Letterhead | undefined,
  businessName: string,
  fields: {
    street: string;
    postalCode: string;
    city: string;
    phone: string;
    email: string;
  },
): Letterhead | null {
  const kept = Object.fromEntries(Object.entries({ ...old }).filter(([key]) => !(key in fields)));
  const next: Record<string, unknown> = { ...kept, name: old?.name ?? businessName };
  for (const [key, text] of Object.entries(fields)) {
    const value = trimmed(text);
    if (value !== undefined) {
      next[key] = value;
    }
  }
  const hasContent = Object.keys(next).some((key) => key !== 'name');
  return hasContent ? (next as Letterhead) : null;
}

/**
 * A number option is saved when the person leaves the field with a valid number that differs
 * from what is stored, not on every keystroke (one event per change).
 */
function DraftNumber({
  label,
  stored,
  suffix,
  save,
}: {
  label: string;
  stored: number | null;
  suffix: string | undefined;
  save: (value: number) => void;
}) {
  const [draft, setDraft] = useState<number | null>(stored);
  return (
    <div
      onBlur={() => {
        if (draft !== null && draft !== stored) {
          save(draft);
        }
      }}
    >
      <NumberField label={label} value={draft} suffix={suffix} onChange={setDraft} />
    </div>
  );
}

const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A time option (`HH:MM`): typed freely, saved on leaving the field once it is a valid time. */
function DraftTime({
  label,
  stored,
  save,
}: {
  label: string;
  stored: string;
  save: (value: string) => void;
}) {
  const [draft, setDraft] = useState(stored);
  return (
    <div
      onBlur={() => {
        if (TIME_OF_DAY.test(draft) && draft !== stored) {
          save(draft);
        }
      }}
    >
      <TextField label={label} value={draft} inputMode="numeric" onChange={setDraft} />
    </div>
  );
}

function OptionRow({
  featureId,
  option,
  stored,
}: {
  featureId: string;
  option: FeatureOptionDefinition;
  stored: unknown;
}) {
  const { catalogue, features } = useAppData();
  const t = useShellTexts().business;
  const run = useCommand();
  const toast = useToast();
  const errorText = useErrorText();
  const label =
    catalogueText(catalogue, 'options', featureId, option.key) ??
    catalogueText(catalogue, 'features', featureId, 'name') ??
    option.key;
  const value = features.resolveOptions(featureId, { [option.key]: stored }).values[option.key];

  const save = (next: boolean | number | string) => {
    run(businessContract['business.features.setOption'], {
      featureId,
      key: option.key,
      value: next,
    }).then(
      () => {
        toast({ text: t.savedText });
      },
      (error: unknown) => {
        toast({ text: errorText(error), tone: 'bad' });
      },
    );
  };

  if (option.type === 'boolean') {
    return (
      <Switch
        label={label}
        checked={value === true}
        onChange={(checked) => {
          save(checked);
        }}
      />
    );
  }
  if (option.type === 'enum') {
    return (
      <SelectField
        label={label}
        options={option.values.map((entry) => ({ value: entry, label: entry }))}
        value={typeof value === 'string' ? value : null}
        onChange={(chosen) => {
          if (chosen !== null) {
            save(chosen);
          }
        }}
      />
    );
  }
  if (option.type === 'number' || option.type === 'minutes' || option.type === 'rappen') {
    return (
      <DraftNumber
        label={label}
        stored={typeof value === 'number' ? value : null}
        suffix={
          option.type === 'minutes'
            ? t.minutesSuffix
            : option.type === 'rappen'
              ? t.rappenSuffix
              : undefined
        }
        save={save}
      />
    );
  }
  if (option.type === 'time') {
    return <DraftTime label={label} stored={typeof value === 'string' ? value : ''} save={save} />;
  }
  return null;
}

function BusinessForm({ business }: { business: Business }) {
  const t = useShellTexts().business;
  const page = useShellTexts().page;
  const { catalogue, features, currency } = useAppData();
  const run = useCommand();
  const toast = useToast();
  const errorText = useErrorText();
  const head = business.letterhead;
  const [name, setName] = useState(business.name);
  const [street, setStreet] = useState(head?.street ?? '');
  const [postalCode, setPostalCode] = useState(head?.postalCode ?? '');
  const [city, setCity] = useState(head?.city ?? '');
  const [phone, setPhone] = useState(head?.phone ?? '');
  const [email, setEmail] = useState(head?.email ?? '');
  const [canton, setCanton] = useState<Canton | null>(business.canton ?? null);
  const [vat, setVat] = useState<VatMethod | null>(business.vatMethod ?? null);
  const [iban, setIban] = useState(business.bank?.iban ?? '');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const mayChange = useRight(RIGHT_SETTINGS);

  const problem = iban.trim() === '' ? undefined : ibanProblem(iban);
  const ibanError =
    problem === 'form' ? t.ibanForm : problem === 'check_digits' ? t.ibanCheck : null;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || problem !== undefined) {
      return;
    }
    setBusy(true);
    setFailure(null);
    const letterhead = letterheadOf(head, name.trim(), { street, postalCode, city, phone, email });
    const bank =
      iban.trim() === ''
        ? business.bank === undefined
          ? undefined
          : null
        : { ...business.bank, iban: normalizeIban(iban) };
    run(businessContract['business.update'], {
      name: name.trim(),
      canton,
      vatMethod: vat,
      ...(letterhead === null && head === undefined ? {} : { letterhead }),
      ...(bank === undefined ? {} : { bank }),
    }).then(
      () => {
        setBusy(false);
        toast({ text: t.savedText });
      },
      (error: unknown) => {
        setBusy(false);
        setFailure(errorText(error));
      },
    );
  };

  const enabled = features.resolve(business.features).features;
  const withOptions = enabled
    .map((id) => features.get(id))
    .filter((feature) => feature.options.length > 0);

  return (
    <fieldset disabled={!mayChange} className="contents">
      {mayChange ? null : <Notice tone="info">{page.noRight}</Notice>}
      <form onSubmit={submit} className="space-y-6" noValidate>
        <Section title={t.nameTitle} titleStyle="group" hint={t.intro}>
          <Card>
            <div className="space-y-5">
              <TextField
                label={t.name}
                hint={t.nameHint}
                value={name}
                required
                maxLength={120}
                onChange={setName}
              />
            </div>
          </Card>
        </Section>
        <Section title={t.addressTitle} titleStyle="group">
          <Card>
            <div className="space-y-5">
              <TextField label={t.street} value={street} optional onChange={setStreet} />
              <TextField
                label={t.postalCode}
                value={postalCode}
                optional
                inputMode="numeric"
                onChange={setPostalCode}
              />
              <TextField label={t.city} value={city} optional onChange={setCity} />
              <TextField label={t.phone} type="tel" value={phone} optional onChange={setPhone} />
              <TextField label={t.email} type="email" value={email} optional onChange={setEmail} />
            </div>
          </Card>
        </Section>
        <Section title={t.taxTitle} titleStyle="group" hint={t.taxHint}>
          <Card>
            <div className="space-y-5">
              <SelectField
                label={t.canton}
                optional
                placeholder={page.none}
                options={CANTONS.map((code) => ({
                  value: code,
                  label: catalogueText(catalogue, 'cantons', code) ?? code,
                }))}
                value={canton}
                onChange={setCanton}
              />
              <SelectField
                label={t.vatMethod}
                optional
                placeholder={page.none}
                options={VAT_METHODS.map((method) => ({
                  value: method,
                  label: catalogueText(catalogue, 'vatMethods', method) ?? method,
                }))}
                value={vat}
                onChange={setVat}
              />
            </div>
          </Card>
        </Section>
        <Section title={t.bankTitle} titleStyle="group">
          <Card>
            <TextField
              label={t.iban}
              hint={t.ibanHint}
              value={iban}
              optional
              error={ibanError}
              autoComplete="off"
              onChange={setIban}
            />
          </Card>
        </Section>
        <Section title={t.currencyTitle} titleStyle="group">
          <Card padding="compact">
            <p>{t.currencyText(currency)}</p>
          </Card>
        </Section>
        <Section title={t.logoTitle} titleStyle="group">
          <Card padding="compact">
            <p className="text-muted">{t.logoText}</p>
          </Card>
        </Section>
        {failure === null ? null : <Notice tone="bad">{failure}</Notice>}
        {mayChange ? (
          <Button type="submit" busy={busy} disabled={name.trim() === '' || problem !== undefined}>
            {page.save}
          </Button>
        ) : null}
      </form>
      <Section title={t.optionsTitle} titleStyle="group" hint={t.optionsHint}>
        {withOptions.length === 0 ? (
          <Card padding="compact">
            <p className="text-muted">{t.noOptions}</p>
          </Card>
        ) : (
          withOptions.map((feature) => (
            <Card key={feature.id}>
              <h3 className="mb-3 font-semibold">
                {catalogueText(catalogue, 'features', feature.id, 'name') ?? feature.id}
              </h3>
              <div className="space-y-4">
                {feature.options.map((option) => (
                  <OptionRow
                    key={option.key}
                    featureId={feature.id}
                    option={option}
                    stored={
                      (business.options[feature.id] as Record<string, unknown> | undefined)?.[
                        option.key
                      ]
                    }
                  />
                ))}
              </div>
            </Card>
          ))
        )}
      </Section>
    </fieldset>
  );
}

/** «Betrieb»: name, address, contact, canton, bank and the options of the functions, through the commands of the business. */
export function BusinessPage() {
  const page = useShellTexts().page;
  const result = useQuery(businessContract['business.get'], {});
  return (
    <SettingsFrame page="business">
      {result === undefined ? (
        <p role="status" className="text-muted">
          {page.loading}
        </p>
      ) : (
        <BusinessForm key={result.business.id} business={result.business} />
      )}
    </SettingsFrame>
  );
}
