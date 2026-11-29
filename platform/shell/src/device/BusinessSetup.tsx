// Origin: BanioX/Randen apps/web/src/features/settings/SetupPage.tsx @ e0f0907 — adapted: the questions and answers come from the register of the functions (kinds, questions, extents) instead of fixed kinds of a trade; one question per screen as there; the first person becomes the owner through `business.create`
import { useMemo, useState, type SyntheticEvent } from 'react';
import {
  Button,
  GroupedList,
  Notice,
  PageHeader,
  SegmentedControl,
  Switch,
  TextField,
} from '@onestrand/ui';
import { namespaceOf, type Extent, type FeatureRegistry } from '@onestrand/features';
import type { MessageTree } from '@onestrand/i18n';
import { useShellTexts } from '../config';
import { catalogueText } from '../settings/common';
import { ChoiceList } from './ChoiceList';
import type { NewBusiness } from './directory';

export interface BusinessSetupProps {
  readonly registry: FeatureRegistry;
  /** The catalogue of the edition: names of kinds, questions, answers and functions. */
  readonly catalogue: MessageTree;
  /** Makes the business; rejects where it could not. */
  readonly create: (input: NewBusiness) => Promise<void>;
  /** Back to where the person came from; absent where there is nothing to go back to. */
  readonly onCancel?: (() => void) | undefined;
}

type Step =
  | { id: 'name' }
  | { id: 'kind' }
  | { id: 'question'; question: string }
  | { id: 'extent' }
  | { id: 'owner' };

const EXTENTS: readonly Extent[] = ['lean', 'usual', 'all'];

/**
 * «Betrieb einrichten»: the name, the kind of business, the questions of the register of the
 * functions, the proposal of the functions with a switch each, and the first person as owner.
 * One question per screen, so it works with one thumb on the iPhone. Nothing is written before
 * «Betrieb anlegen»; an error leaves the device as it was.
 */
export function BusinessSetup({ registry, catalogue, create, onCancel }: BusinessSetupProps) {
  const texts = useShellTexts().setup;
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [kind, setKind] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Readonly<Record<string, readonly string[]>>>({});
  const [extent, setExtent] = useState<Extent>('usual');
  /** The functions as the person switched them; null while the proposal stands. */
  const [chosen, setChosen] = useState<readonly string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const kinds = useMemo(() => (kind === null ? [] : [kind]), [kind]);
  const questions = registry.questionsFor(kinds);
  const steps: readonly Step[] = [
    { id: 'name' },
    ...(registry.kinds.length === 0 ? [] : [{ id: 'kind' } as const]),
    ...questions.map((question) => ({ id: 'question', question: question.id }) as const),
    { id: 'extent' },
    { id: 'owner' },
  ];
  const step = steps[Math.min(index, steps.length - 1)] ?? { id: 'name' };
  const proposal = registry.propose({ kinds, answers });
  const features = chosen ?? proposal[extent];
  const text = (...path: readonly string[]) => catalogueText(catalogue, ...path);

  const ready: boolean = (() => {
    switch (step.id) {
      case 'name':
        return name.trim() !== '';
      case 'kind':
        return kind !== null;
      case 'question':
        return (answers[step.question]?.length ?? 0) > 0;
      case 'extent':
        return true;
      case 'owner':
        return owner.trim() !== '';
    }
  })();
  const last = step.id === 'owner';

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!ready || busy) {
      return;
    }
    if (!last) {
      setIndex(index + 1);
      return;
    }
    setBusy(true);
    setFailed(false);
    create({
      name: name.trim(),
      ownerName: owner.trim(),
      kinds,
      industries: kind === null ? [] : [namespaceOf(kind) ?? ''].filter((id) => id !== ''),
      features,
    }).catch(() => {
      setFailed(true);
      setBusy(false);
    });
  };

  const counted = steps.length;
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title={texts.title} subtitle={texts.step(index + 1, counted)} />
      <form noValidate onSubmit={submit} className="space-y-6">
        {step.id === 'name' ? (
          <div className="space-y-3">
            <h2 className="text-xl font-semibold">{texts.nameTitle}</h2>
            <TextField
              label={texts.nameLabel}
              hint={texts.nameHint}
              value={name}
              onChange={setName}
              required
              maxLength={120}
              autoComplete="organization"
            />
          </div>
        ) : null}
        {step.id === 'kind' ? (
          <ChoiceList
            legend={texts.kindTitle}
            hint={texts.kindHint}
            choices={registry.kinds.map((entry) => ({
              id: entry.id,
              label: text('kinds', entry.id) ?? entry.id,
            }))}
            value={kind === null ? [] : [kind]}
            onChange={([next]) => {
              setKind(next ?? null);
              setAnswers({});
              setChosen(null);
            }}
          />
        ) : null}
        {step.id === 'question'
          ? (() => {
              const question = questions.find((entry) => entry.id === step.question);
              return question === undefined ? null : (
                <ChoiceList
                  legend={text('questions', question.id, 'text') ?? question.id}
                  multiple={question.multiple}
                  choices={question.answers.map((answer) => ({
                    id: answer.id,
                    label: text('questions', question.id, 'answers', answer.id) ?? answer.id,
                  }))}
                  value={answers[question.id] ?? []}
                  onChange={(value) => {
                    setAnswers({ ...answers, [question.id]: value });
                    setChosen(null);
                  }}
                />
              );
            })()
          : null}
        {step.id === 'extent' ? (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">{texts.extentTitle}</h2>
            <p className="text-muted">{texts.extentHint}</p>
            <SegmentedControl<Extent>
              label={texts.extentLabel}
              value={extent}
              options={EXTENTS.map((id) => ({ value: id, label: texts.extents[id] }))}
              onChange={(next) => {
                setExtent(next);
                setChosen(null);
              }}
            />
            <GroupedList label={texts.functionsLabel}>
              {registry.features
                .filter((feature) => !feature.core)
                .map((feature) => (
                  <li
                    key={feature.id}
                    className="px-4 py-2 not-first:border-t not-first:border-line"
                  >
                    <Switch
                      label={text('features', feature.id, 'name') ?? feature.id}
                      description={text('features', feature.id, 'summary')}
                      checked={features.includes(feature.id)}
                      onChange={(on) => {
                        setChosen(registry.switchFeature(features, feature.id, on).features);
                      }}
                    />
                  </li>
                ))}
            </GroupedList>
            <Notice tone="info">{texts.alwaysText}</Notice>
          </div>
        ) : null}
        {step.id === 'owner' ? (
          <div className="space-y-3">
            <h2 className="text-xl font-semibold">{texts.ownerTitle}</h2>
            <TextField
              label={texts.ownerLabel}
              hint={texts.ownerHint}
              value={owner}
              onChange={setOwner}
              required
              maxLength={80}
              autoComplete="name"
            />
          </div>
        ) : null}
        {failed ? <Notice tone="bad">{texts.failed}</Notice> : null}
        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button type="submit" disabled={!ready} busy={busy}>
            {last ? texts.done : texts.next}
          </Button>
          {index > 0 ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIndex(index - 1);
              }}
            >
              {texts.back}
            </Button>
          ) : onCancel === undefined ? null : (
            <Button type="button" variant="secondary" onClick={onCancel}>
              {texts.cancel}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
