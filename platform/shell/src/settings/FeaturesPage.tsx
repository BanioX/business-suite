import { useState } from 'react';
import { Card, ConfirmDialog, Notice, Section, Switch, useToast } from '@onestrand/ui';
import { RIGHT_SETTINGS, businessContract } from '@onestrand/business';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import { useCommand, useErrorText, useQuery, useRight } from '../hooks';
import { SettingsFrame, catalogueText } from './common';

interface Pending {
  readonly id: string;
  readonly on: boolean;
  readonly others: readonly string[];
}

/**
 * «Funktionen»: every function the register of the edition holds, grouped by module. A function
 * that others build on or need says so («braucht …»), and a switch that takes others along asks
 * first and names them. The core is shown and cannot be switched. Nothing is shown that no
 * industry or platform package registered: the list is the register.
 */
export function FeaturesPage() {
  const t = useShellTexts().features;
  const page = useShellTexts().page;
  const { catalogue, features } = useAppData();
  const business = useQuery(businessContract['business.get'], {});
  const run = useCommand();
  const toast = useToast();
  const errorText = useErrorText();
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const mayChange = useRight(RIGHT_SETTINGS);

  const nameOf = (id: string) => catalogueText(catalogue, 'features', id, 'name') ?? id;
  const on = new Set(
    business === undefined ? [] : features.resolve(business.business.features).features,
  );

  const apply = (id: string, turnOn: boolean) => {
    setBusy(true);
    run(businessContract['business.features.switch'], { featureId: id, on: turnOn }).then(
      () => {
        setBusy(false);
        setPending(null);
        toast({ text: t.switched });
      },
      (error: unknown) => {
        setBusy(false);
        setPending(null);
        toast({ text: errorText(error), tone: 'bad' });
      },
    );
  };

  const ask = (id: string, turnOn: boolean) => {
    const result = features.switchFeature([...on], id, turnOn);
    const others = (turnOn ? result.turnedOn : result.turnedOff).filter((other) => other !== id);
    if (others.length === 0) {
      apply(id, turnOn);
    } else {
      setPending({ id, on: turnOn, others });
    }
  };

  const groups = features.groups
    .map((group) => ({ group, ids: features.featuresOfGroup(group.id) }))
    .filter((entry) => entry.ids.length > 0);

  return (
    <SettingsFrame page="features">
      <p className="text-muted">{t.intro}</p>
      {mayChange ? null : <Notice tone="info">{page.noRight}</Notice>}
      {business === undefined ? null : groups.length === 0 ? (
        <Notice tone="info">{t.empty}</Notice>
      ) : (
        groups.map(({ group, ids }) => (
          <Section
            key={group.id}
            title={catalogueText(catalogue, 'modules', group.id, 'name') ?? group.id}
            titleStyle="group"
          >
            <Card>
              <ul className="divide-y divide-line">
                {ids.map((id) => {
                  const definition = features.get(id);
                  const needs = features.requiredFor(id).filter((other) => other !== id);
                  const summary = catalogueText(catalogue, 'features', id, 'summary');
                  const description = [
                    summary,
                    needs.length === 0 ? undefined : `${t.needs} ${needs.map(nameOf).join(', ')}`,
                    definition.core ? t.core : undefined,
                  ]
                    .filter((part): part is string => part !== undefined)
                    .join(' · ');
                  return (
                    <li key={id} className="py-3 first:pt-0 last:pb-0">
                      <Switch
                        label={nameOf(id)}
                        description={description === '' ? undefined : description}
                        checked={on.has(id)}
                        disabled={definition.core || busy || !mayChange}
                        onChange={(checked) => {
                          ask(id, checked);
                        }}
                      />
                    </li>
                  );
                })}
              </ul>
            </Card>
          </Section>
        ))
      )}
      <ConfirmDialog
        open={pending !== null}
        title={pending?.on ? t.onTitle : t.offTitle}
        text={
          pending === null
            ? ''
            : (pending.on ? t.onText : t.offText)(
                nameOf(pending.id),
                pending.others.map(nameOf).join(', '),
              )
        }
        confirmLabel={pending?.on ? t.confirmOn : t.confirmOff}
        tone={pending?.on ? 'default' : 'danger'}
        onConfirm={() => {
          if (pending !== null) {
            apply(pending.id, pending.on);
          }
        }}
        onCancel={() => {
          setPending(null);
        }}
      />
    </SettingsFrame>
  );
}
