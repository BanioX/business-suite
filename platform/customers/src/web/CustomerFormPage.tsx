import { useState, type SyntheticEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useCommand, useErrorText, useQueryResult } from '@onestrand/shell';
import { Button, Notice, PageHeader, SelectField, TextField, useToast } from '@onestrand/ui';
import { customersContract } from '../contract';
import {
  CUSTOMER_KINDS,
  DOCUMENT_LANGUAGES,
  type Customer,
  type CustomerDraft,
  type CustomerKind,
  type DocumentLanguage,
} from '../model';
import { customerPath, LIST_PATH, useTexts } from './texts';

interface Form {
  kind: CustomerKind;
  name: string;
  givenName: string;
  phone: string;
  email: string;
  street: string;
  postalCode: string;
  city: string;
  sector: string;
  reference: string;
  documentLanguage: DocumentLanguage;
}

const EMPTY: Form = {
  kind: 'company',
  name: '',
  givenName: '',
  phone: '',
  email: '',
  street: '',
  postalCode: '',
  city: '',
  sector: '',
  reference: '',
  documentLanguage: 'de',
};

function formOf(customer: Customer): Form {
  return {
    kind: customer.kind,
    name: customer.name,
    givenName: customer.givenName ?? '',
    phone: customer.phone ?? '',
    email: customer.email ?? '',
    street: customer.address?.street ?? '',
    postalCode: customer.address?.postalCode ?? '',
    city: customer.address?.city ?? '',
    sector: customer.sector ?? '',
    reference: customer.reference ?? '',
    documentLanguage: customer.documentLanguage,
  };
}

/** Only the fields that hold something: the contract takes no empty strings. */
function draftOf(form: Form): CustomerDraft {
  const text = (value: string) => {
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  };
  const address = {
    street: text(form.street),
    postalCode: text(form.postalCode),
    city: text(form.city),
  };
  const present = Object.fromEntries(
    Object.entries(address).filter(([, value]) => value !== undefined),
  );
  const optional = {
    givenName: form.kind === 'private' ? text(form.givenName) : undefined,
    phone: text(form.phone),
    email: text(form.email),
    sector: text(form.sector),
    reference: text(form.reference),
  };
  return {
    kind: form.kind,
    name: form.name.trim(),
    documentLanguage: form.documentLanguage,
    ...Object.fromEntries(Object.entries(optional).filter(([, value]) => value !== undefined)),
    ...(Object.keys(present).length === 0 ? {} : { address: present }),
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A new customer, or the change of one (`kundschaft/:customerId/bearbeiten`). Visible are the
 * fields used almost always: kind, name and phone (S-32); the rest lies behind «Mehr Angaben».
 */
export function CustomerFormPage() {
  const t = useTexts()['customers.form'];
  const { customerId } = useParams();
  const editing = customerId !== undefined;
  const existing = useQueryResult(
    customersContract['customers.get'],
    { customerId: customerId ?? '' },
    { enabled: editing },
  );
  const errorText = useErrorText();
  if (!editing) {
    return <CustomerForm initial={EMPTY} />;
  }
  if (existing.status === 'error') {
    return (
      <>
        <PageHeader title={t.editTitle} back={{ href: LIST_PATH, label: t.back }} />
        <Notice tone="bad">{errorText(existing.error)}</Notice>
      </>
    );
  }
  if (existing.status === 'loading') {
    return (
      <PageHeader title={t.editTitle} back={{ href: customerPath(customerId), label: t.back }} />
    );
  }
  return (
    <CustomerForm
      key={existing.data.customer.id}
      initial={formOf(existing.data.customer)}
      customerId={customerId}
    />
  );
}

/** The form itself, filled once from what it is given: a new customer, or the one being changed. */
function CustomerForm({ initial, customerId }: { initial: Form; customerId?: string }) {
  const screens = useTexts();
  const t = screens['customers.form'];
  const words = screens['customers.words'];
  const editing = customerId !== undefined;
  const run = useCommand();
  const errorText = useErrorText();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form>(initial);
  const [more, setMore] = useState(
    initial.email !== '' ||
      initial.street !== '' ||
      initial.city !== '' ||
      initial.sector !== '' ||
      initial.reference !== '',
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set =
    <TKey extends keyof Form>(key: TKey) =>
    (value: Form[TKey]) => {
      setForm((current) => ({ ...current, [key]: value }));
    };

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (form.name.trim() === '') {
      setProblem(t.missing);
      return;
    }
    if (form.email.trim() !== '' && !EMAIL.test(form.email.trim())) {
      setProblem(t.badEmail);
      return;
    }
    setBusy(true);
    const customer = draftOf(form);
    const saved = editing
      ? run(customersContract['customers.update'], { customerId, customer }).then(
          ({ customer: row }) => row.id,
        )
      : run(customersContract['customers.create'], { customer, contacts: [] }).then(
          ({ customer: row }) => row.id,
        );
    saved.then(
      (id) => {
        toast({ text: t.saved, tone: 'ok' });
        void navigate(customerPath(id), { replace: true });
      },
      (error: unknown) => {
        setBusy(false);
        setProblem(errorText(error));
      },
    );
  };

  const back = customerId === undefined ? LIST_PATH : customerPath(customerId);
  return (
    <>
      <PageHeader title={editing ? t.editTitle : t.newTitle} back={{ href: back, label: t.back }} />
      <form noValidate className="space-y-4" onSubmit={submit}>
        <SelectField
          label={t.kind}
          options={CUSTOMER_KINDS.map((kind) => ({ value: kind, label: words.kinds[kind] }))}
          value={form.kind}
          onChange={(value) => {
            set('kind')(value ?? 'company');
          }}
          required
        />
        <TextField
          label={form.kind === 'private' ? t.familyName : t.companyName}
          value={form.name}
          onChange={set('name')}
          maxLength={200}
          autoComplete={form.kind === 'private' ? 'family-name' : 'organization'}
          required
        />
        {form.kind === 'private' && (
          <TextField
            label={t.givenName}
            value={form.givenName}
            onChange={set('givenName')}
            maxLength={120}
            autoComplete="given-name"
            optional
          />
        )}
        <TextField
          label={t.phone}
          type="tel"
          inputMode="tel"
          value={form.phone}
          onChange={set('phone')}
          maxLength={40}
          autoComplete="tel"
          optional
        />
        {more ? (
          <>
            <TextField
              label={t.email}
              type="email"
              inputMode="email"
              value={form.email}
              onChange={set('email')}
              maxLength={120}
              autoComplete="email"
              optional
            />
            <TextField
              label={t.street}
              value={form.street}
              onChange={set('street')}
              maxLength={120}
              autoComplete="street-address"
              optional
            />
            <div className="grid grid-cols-[7rem_1fr] gap-3">
              <TextField
                label={t.postalCode}
                inputMode="numeric"
                value={form.postalCode}
                onChange={set('postalCode')}
                maxLength={10}
                autoComplete="postal-code"
                optional
              />
              <TextField
                label={t.city}
                value={form.city}
                onChange={set('city')}
                maxLength={80}
                autoComplete="address-level2"
                optional
              />
            </div>
            <TextField
              label={t.sector}
              hint={t.sectorHint}
              value={form.sector}
              onChange={set('sector')}
              maxLength={120}
              optional
            />
            <TextField
              label={t.reference}
              value={form.reference}
              onChange={set('reference')}
              maxLength={40}
              optional
            />
            <SelectField
              label={t.language}
              options={DOCUMENT_LANGUAGES.map((language) => ({
                value: language,
                label: words.languages[language],
              }))}
              value={form.documentLanguage}
              onChange={(value) => {
                set('documentLanguage')(value ?? 'de');
              }}
              required
            />
          </>
        ) : null}
        <Button
          variant="quiet"
          onClick={() => {
            setMore(!more);
          }}
        >
          {more ? t.less : t.more}
        </Button>
        {problem !== null && <Notice tone="bad">{problem}</Notice>}
        <Button type="submit" busy={busy}>
          {t.save}
        </Button>
      </form>
    </>
  );
}
