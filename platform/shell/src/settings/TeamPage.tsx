import { useState, type SubmitEvent } from 'react';
import { Plus, UserRound } from 'lucide-react';
import {
  Button,
  Checkbox,
  GroupedList,
  ListRow,
  Notice,
  SelectField,
  Sheet,
  StatusChip,
  TextField,
  useToast,
} from '@onestrand/ui';
import { ACCESS_LEVELS, type AccessLevel } from '@onestrand/contract';
import { isOwner, type Profile } from '@onestrand/access';
import {
  RIGHT_PEOPLE_ROLES,
  businessContract,
  type Business,
  type Person,
} from '@onestrand/business';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import type { ShellMessages } from '../messages';
import { useCommand, useErrorText, useQuery, useRight } from '../hooks';
import { SettingsFrame, catalogueText } from './common';

type TeamTexts = ShellMessages['team'];

type Chosen = AccessLevel | 'none';
const CHOICES: readonly Chosen[] = ['none', ...ACCESS_LEVELS];

const LEVEL_TEXT: Readonly<Record<Chosen, keyof TeamTexts>> = {
  none: 'levelNone',
  view: 'levelView',
  operate: 'levelOperate',
  manage: 'levelManage',
};

/** The profile that a form describes: levels other than «nichts» and the rights that were ticked. */
export function customProfile(
  levels: Readonly<Record<string, Chosen>>,
  rights: readonly string[],
): Profile {
  const kept: Record<string, AccessLevel> = {};
  for (const [feature, level] of Object.entries(levels)) {
    if (level !== 'none') {
      kept[feature] = level;
    }
  }
  return { type: 'custom', levels: kept, rights: [...rights] };
}

interface PersonSheetProps {
  readonly person: Person | undefined;
  readonly business: Business;
  readonly onClose: () => void;
}

/** One person: name, role, a level per function that is on, and the sensitive rights. */
function PersonSheet({ person, business, onClose }: PersonSheetProps) {
  const t = useShellTexts().team;
  const page = useShellTexts().page;
  const { catalogue, features, rights } = useAppData();
  const run = useCommand();
  const toast = useToast();
  const errorText = useErrorText();
  const fixed = person !== undefined && isOwner(person.profile);
  const [name, setName] = useState(person?.name ?? '');
  const [levels, setLevels] = useState<Record<string, Chosen>>(() => {
    const start: Record<string, Chosen> = {};
    if (person !== undefined && !isOwner(person.profile)) {
      Object.assign(start, person.profile.levels);
    }
    return start;
  });
  const [granted, setGranted] = useState<readonly string[]>(
    person !== undefined && !isOwner(person.profile) ? person.profile.rights : [],
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const on = features.resolve(business.features).features;
  const nameOf = (id: string) => catalogueText(catalogue, 'features', id, 'name') ?? id;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || name.trim() === '') {
      return;
    }
    setBusy(true);
    setFailure(null);
    const profile = customProfile(levels, granted);
    const done = () => {
      setBusy(false);
      toast({ text: t.saved });
      onClose();
    };
    const failed = (error: unknown) => {
      setBusy(false);
      setFailure(errorText(error));
    };
    if (person === undefined) {
      run(businessContract['business.people.add'], { name: name.trim(), profile }).then(
        done,
        failed,
      );
    } else {
      run(businessContract['business.people.update'], {
        personId: person.id,
        name: name.trim(),
        ...(fixed ? {} : { profile }),
      }).then(done, failed);
    }
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={person === undefined ? t.add : t.edit}
      footer={
        <Button type="submit" form="person-form" busy={busy} disabled={name.trim() === ''}>
          {page.save}
        </Button>
      }
    >
      <form id="person-form" onSubmit={submit} className="space-y-5" noValidate>
        <p className="text-muted">{t.noData}</p>
        <TextField label={t.name} value={name} required maxLength={80} onChange={setName} />
        {fixed ? (
          <Notice tone="info">{t.ownerFixed}</Notice>
        ) : (
          <>
            <h3 className="font-semibold">{t.levels}</h3>
            <p className="text-muted">{t.levelsHint}</p>
            {on.map((id) => (
              <SelectField
                key={id}
                label={nameOf(id)}
                options={CHOICES.map((level) => ({
                  value: level,
                  label: t[LEVEL_TEXT[level]] as string,
                }))}
                value={levels[id] ?? 'none'}
                onChange={(chosen) => {
                  setLevels((before) => ({ ...before, [id]: chosen ?? 'none' }));
                }}
              />
            ))}
            {rights === undefined || rights.rights.length === 0 ? null : (
              <>
                <h3 className="font-semibold">{t.rights}</h3>
                {rights.rights.map((right) => (
                  <Checkbox
                    key={right.id}
                    label={catalogueText(catalogue, 'rights', right.id, 'name') ?? right.id}
                    description={catalogueText(catalogue, 'rights', right.id, 'summary')}
                    checked={granted.includes(right.id)}
                    onChange={(checked) => {
                      setGranted((before) =>
                        checked ? [...before, right.id] : before.filter((id) => id !== right.id),
                      );
                    }}
                  />
                ))}
              </>
            )}
          </>
        )}
        {failure === null ? null : <Notice tone="bad">{failure}</Notice>}
        {person === undefined || fixed ? null : <ActiveButton person={person} onDone={onClose} />}
      </form>
    </Sheet>
  );
}

/** Takes a person out of service or back; the business keeps one owner (the command refuses the rest). */
function ActiveButton({ person, onDone }: { person: Person; onDone: () => void }) {
  const t = useShellTexts().team;
  const run = useCommand();
  const toast = useToast();
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={person.active ? 'danger' : 'secondary'}
      busy={busy}
      onClick={() => {
        setBusy(true);
        run(businessContract['business.people.setActive'], {
          personId: person.id,
          active: !person.active,
        }).then(
          () => {
            setBusy(false);
            toast({ text: t.saved });
            onDone();
          },
          (error: unknown) => {
            setBusy(false);
            toast({ text: errorText(error), tone: 'bad' });
          },
        );
      }}
    >
      {person.active ? t.deactivate : t.reactivate}
    </Button>
  );
}

/**
 * «Team»: the people of the business with their role and how many functions they reach. Adding
 * a person and changing a role need the right to manage people and roles (`people_roles`);
 * without it the list is read-only and no button appears. Only a name and a role are kept:
 * no wage, no address. The business keeps at least one owner.
 */
export function TeamPage() {
  const t = useShellTexts().team;
  const mayChange = useRight(RIGHT_PEOPLE_ROLES);
  const people = useQuery(businessContract['business.people.list'], {});
  const business = useQuery(businessContract['business.get'], {});
  const [editing, setEditing] = useState<Person | 'new' | null>(null);

  return (
    <SettingsFrame page="team">
      <p className="text-muted">{t.intro}</p>
      {people === undefined ? null : people.people.length === 0 ? (
        <Notice tone="info">{t.empty}</Notice>
      ) : (
        <GroupedList label={t.people}>
          {people.people.map((person) => {
            const count = isOwner(person.profile)
              ? undefined
              : Object.keys(person.profile.levels).length;
            return (
              <ListRow
                key={person.id}
                icon={UserRound}
                title={person.name}
                subtitle={count === undefined ? t.owner : t.summary(count)}
                trailing={
                  person.active ? undefined : <StatusChip tone="neutral">{t.inactive}</StatusChip>
                }
                {...(mayChange
                  ? {
                      onClick: () => {
                        setEditing(person);
                      },
                    }
                  : {})}
              />
            );
          })}
        </GroupedList>
      )}
      {mayChange ? (
        <div>
          <Button
            icon={Plus}
            variant="secondary"
            onClick={() => {
              setEditing('new');
            }}
          >
            {t.add}
          </Button>
        </div>
      ) : null}
      {mayChange && editing !== null && business !== undefined ? (
        <PersonSheet
          key={editing === 'new' ? 'new' : editing.id}
          person={editing === 'new' ? undefined : editing}
          business={business.business}
          onClose={() => {
            setEditing(null);
          }}
        />
      ) : null}
    </SettingsFrame>
  );
}
