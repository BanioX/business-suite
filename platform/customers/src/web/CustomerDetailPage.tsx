import { useState, type SyntheticEvent } from 'react';
import { useParams } from 'react-router';
import { formatSwissDate, toLocalDate, type LocalDate } from '@onestrand/core';
import { useCan, useCommand, useErrorText, useQueryResult, useToday } from '@onestrand/shell';
import {
  Button,
  ButtonLink,
  Card,
  Checkbox,
  DateField,
  GroupedList,
  ListRow,
  Notice,
  PageHeader,
  Section,
  SelectField,
  TextArea,
  TextField,
  useToast,
} from '@onestrand/ui';
import { customersContract } from '../contract';
import { CUSTOMERS_FEATURE } from '../entries';
import { NOTE_KINDS, type Contact, type Customer, type Note, type NoteKind } from '../model';
import { displayName, editPath, LIST_PATH, useTexts } from './texts';

type DetailTexts = ReturnType<typeof useTexts>['customers.detail'];
type Run = ReturnType<typeof useCommand>;

/** Everything about one customer: how to reach them, what comes next, what was said, who to ask. */
export function CustomerDetailPage() {
  const screens = useTexts();
  const t = screens['customers.detail'];
  const { customerId = '' } = useParams();
  const result = useQueryResult(customersContract['customers.get'], { customerId });
  const operate = useCan(CUSTOMERS_FEATURE, 'operate');
  const manage = useCan(CUSTOMERS_FEATURE, 'manage');
  const errorText = useErrorText();
  const run = useCommand();
  const toast = useToast();

  if (result.status === 'error') {
    return (
      <>
        <PageHeader title={t.back} back={{ href: LIST_PATH, label: t.back }} />
        <Notice tone="info">{t.gone}</Notice>
      </>
    );
  }
  if (result.status === 'loading') {
    return <PageHeader title={t.back} back={{ href: LIST_PATH, label: t.back }} />;
  }
  const { customer, contacts, notes } = result.data;
  const archived = customer.archivedAt !== undefined;
  const changes = operate && !archived;

  const toggleArchive = () => {
    const operation = archived
      ? customersContract['customers.reactivate']
      : customersContract['customers.archive'];
    run(operation, { customerId: customer.id }).then(
      () => {
        toast({ text: archived ? t.reactivated : t.archivedDone, tone: 'ok' });
      },
      (error: unknown) => {
        toast({ text: errorText(error), tone: 'bad' });
      },
    );
  };

  return (
    <>
      <PageHeader
        title={displayName(customer)}
        subtitle={screens['customers.words'].kinds[customer.kind]}
        back={{ href: LIST_PATH, label: t.back }}
        actions={
          changes ? (
            <ButtonLink href={editPath(customer.id)} variant="secondary">
              {t.edit}
            </ButtonLink>
          ) : undefined
        }
      />
      <div className="space-y-6">
        {archived && <Notice tone="info">{t.archived}</Notice>}
        <Reach customer={customer} t={t} />
        <NextStep customer={customer} t={t} editable={changes} run={run} />
        <Notes customer={customer} notes={notes} t={t} editable={operate} run={run} />
        <Contacts customer={customer} contacts={contacts} t={t} editable={changes} run={run} />
        {manage && (
          <Button variant={archived ? 'secondary' : 'danger'} onClick={toggleArchive}>
            {archived ? t.reactivate : t.archive}
          </Button>
        )}
      </div>
    </>
  );
}

/** Call and write with the device's own apps; the address as text. */
function Reach({ customer, t }: { customer: Customer; t: DetailTexts }) {
  const address = customer.address;
  const lines = [
    address?.street,
    [address?.postalCode, address?.city].filter(Boolean).join(' '),
  ].filter((line) => line !== undefined && line !== '');
  if (customer.phone === undefined && customer.email === undefined && lines.length === 0) {
    return null;
  }
  return (
    <Card>
      {lines.length > 0 && <p className="mb-3 whitespace-pre-line">{lines.join('\n')}</p>}
      <div className="flex flex-wrap gap-3">
        {customer.phone !== undefined && (
          <ButtonLink href={`tel:${customer.phone.replace(/\s/g, '')}`} variant="secondary">
            {`${t.call} ${customer.phone}`}
          </ButtonLink>
        )}
        {customer.email !== undefined && (
          <ButtonLink href={`mailto:${customer.email}`} variant="secondary">
            {t.mail}
          </ButtonLink>
        )}
      </div>
    </Card>
  );
}

function NextStep({
  customer,
  t,
  editable,
  run,
}: {
  customer: Customer;
  t: DetailTexts;
  editable: boolean;
  run: Run;
}) {
  const today = useToday();
  const toast = useToast();
  const errorText = useErrorText();
  const [title, setTitle] = useState('');
  const [due, setDue] = useState<LocalDate | null>(today);
  const [problem, setProblem] = useState<string | null>(null);
  const step = customer.nextStep;

  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    if (title.trim() === '' || due === null) {
      setProblem(t.stepMissing);
      return;
    }
    run(customersContract['customers.setNextStep'], {
      customerId: customer.id,
      nextStep: { title: title.trim(), due },
    }).then(
      () => {
        setTitle('');
        setProblem(null);
        toast({ text: t.stepSaved, tone: 'ok' });
      },
      (error: unknown) => {
        setProblem(errorText(error));
      },
    );
  };
  const done = () => {
    run(customersContract['customers.setNextStep'], {
      customerId: customer.id,
      nextStep: null,
    }).then(
      () => {
        toast({ text: t.stepCleared, tone: 'ok' });
      },
      (error: unknown) => {
        toast({ text: errorText(error), tone: 'bad' });
      },
    );
  };

  return (
    <Section title={t.nextStep} titleStyle="title">
      <Card>
        {step === undefined ? (
          <p className="text-muted">{t.noNextStep}</p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{step.title}</p>
              <p className="text-muted">{formatSwissDate(step.due)}</p>
            </div>
            {editable && (
              <Button variant="secondary" onClick={done}>
                {t.stepDone}
              </Button>
            )}
          </div>
        )}
        {editable && (
          <form noValidate className="mt-4 space-y-3" onSubmit={save}>
            <TextField label={t.stepTitle} value={title} onChange={setTitle} maxLength={200} />
            <DateField label={t.stepDue} value={due} onChange={setDue} />
            {problem !== null && <Notice tone="bad">{problem}</Notice>}
            <Button type="submit" variant="secondary">
              {t.stepSave}
            </Button>
          </form>
        )}
      </Card>
    </Section>
  );
}

function Notes({
  customer,
  notes,
  t,
  editable,
  run,
}: {
  customer: Customer;
  notes: readonly Note[];
  t: DetailTexts;
  editable: boolean;
  run: Run;
}) {
  const words = useTexts()['customers.words'];
  const toast = useToast();
  const errorText = useErrorText();
  const [kind, setKind] = useState<NoteKind>('note');
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    if (text.trim() === '') {
      setProblem(t.noteMissing);
      return;
    }
    run(customersContract['customers.notes.add'], {
      customerId: customer.id,
      kind,
      at: new Date().toISOString(),
      text: text.trim(),
    }).then(
      () => {
        setText('');
        setProblem(null);
        toast({ text: t.noteSaved, tone: 'ok' });
      },
      (error: unknown) => {
        setProblem(errorText(error));
      },
    );
  };

  return (
    <Section title={t.notes} titleStyle="title">
      {editable && (
        <Card>
          <form noValidate className="space-y-3" onSubmit={save}>
            <SelectField
              label={t.noteKind}
              options={NOTE_KINDS.map((value) => ({ value, label: words.notes[value] }))}
              value={kind}
              onChange={(value) => {
                setKind(value ?? 'note');
              }}
            />
            <TextArea
              label={t.noteText}
              value={text}
              onChange={setText}
              rows={3}
              maxLength={4000}
            />
            {problem !== null && <Notice tone="bad">{problem}</Notice>}
            <Button type="submit" variant="secondary">
              {t.noteSave}
            </Button>
          </form>
        </Card>
      )}
      {notes.length === 0 ? (
        <p className="mt-3 text-muted">{t.noNotes}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {notes.map((note) => (
            <li key={note.id}>
              <Card>
                <p className="text-sm text-muted">
                  {`${words.notes[note.kind]}, ${formatSwissDate(toLocalDate(note.at))}`}
                </p>
                <p className="whitespace-pre-line">{note.text}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Contacts({
  customer,
  contacts,
  t,
  editable,
  run,
}: {
  customer: Customer;
  contacts: readonly Contact[];
  t: DetailTexts;
  editable: boolean;
  run: Run;
}) {
  const toast = useToast();
  const errorText = useErrorText();
  const [open, setOpen] = useState(false);
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [position, setPosition] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [primary, setPrimary] = useState(contacts.length === 0);
  const [problem, setProblem] = useState<string | null>(null);

  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    if (familyName.trim() === '') {
      setProblem(t.contactMissing);
      return;
    }
    const optional = {
      givenName: givenName.trim(),
      position: position.trim(),
      phone: phone.trim(),
      email: email.trim(),
    };
    run(customersContract['customers.contacts.add'], {
      customerId: customer.id,
      contact: {
        familyName: familyName.trim(),
        primary,
        ...Object.fromEntries(Object.entries(optional).filter(([, value]) => value !== '')),
      },
    }).then(
      () => {
        setOpen(false);
        setGivenName('');
        setFamilyName('');
        setPosition('');
        setPhone('');
        setEmail('');
        setProblem(null);
        toast({ text: t.contactSaved, tone: 'ok' });
      },
      (error: unknown) => {
        setProblem(errorText(error));
      },
    );
  };
  const remove = (contact: Contact) => {
    run(customersContract['customers.contacts.remove'], { contactId: contact.id }).then(
      () => {
        toast({ text: t.contactRemoved, tone: 'ok' });
      },
      (error: unknown) => {
        toast({ text: errorText(error), tone: 'bad' });
      },
    );
  };

  return (
    <Section title={t.contacts} titleStyle="title">
      {contacts.length === 0 ? (
        <p className="text-muted">{t.noContacts}</p>
      ) : (
        <GroupedList label={t.contacts}>
          {contacts.map((contact) => (
            <ListRow
              key={contact.id}
              title={[contact.givenName, contact.familyName].filter(Boolean).join(' ')}
              subtitle={[
                contact.primary ? t.primary : undefined,
                contact.position,
                contact.phone,
                contact.email,
              ]
                .filter(Boolean)
                .join(' · ')}
              trailing={
                editable ? (
                  <Button
                    variant="quiet"
                    onClick={() => {
                      remove(contact);
                    }}
                  >
                    {t.contactRemove}
                  </Button>
                ) : undefined
              }
            />
          ))}
        </GroupedList>
      )}
      {editable &&
        (open ? (
          <Card>
            <form noValidate className="mt-1 space-y-3" onSubmit={save}>
              <TextField
                label={t.contactGivenName}
                value={givenName}
                onChange={setGivenName}
                maxLength={120}
                optional
              />
              <TextField
                label={t.contactFamilyName}
                value={familyName}
                onChange={setFamilyName}
                maxLength={120}
                required
              />
              <TextField
                label={t.contactPosition}
                value={position}
                onChange={setPosition}
                maxLength={120}
                optional
              />
              <TextField
                label={t.contactPhone}
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={setPhone}
                maxLength={40}
                optional
              />
              <TextField
                label={t.contactEmail}
                type="email"
                inputMode="email"
                value={email}
                onChange={setEmail}
                maxLength={120}
                optional
              />
              <Checkbox label={t.contactPrimary} checked={primary} onChange={setPrimary} />
              {problem !== null && <Notice tone="bad">{problem}</Notice>}
              <Button type="submit" variant="secondary">
                {t.contactSave}
              </Button>
            </form>
          </Card>
        ) : (
          <div className="mt-3">
            <Button
              variant="secondary"
              onClick={() => {
                setOpen(true);
              }}
            >
              {t.contactAdd}
            </Button>
          </div>
        ))}
    </Section>
  );
}
