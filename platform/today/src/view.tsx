import { Circle, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  ButtonLink,
  Button,
  Card,
  EmptyState,
  GroupedList,
  KpiGrid,
  ListRow,
  Section,
  StatTile,
  type StatTone,
} from '@onestrand/ui';
import {
  limitFigures,
  limitRows,
  openSteps,
  orderCards,
  type FirstStep,
  type TodayItem,
} from './model';
import { todayMessages, type TodayMessages } from './messages';

/** One row of a card: what, a quiet line under it, and where it leads. */
export interface CardRow {
  readonly key: string;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly href: string;
}

export interface CardFrameProps {
  /** What the card is: «Heutige Einsätze». */
  readonly title: string;
  readonly rows: readonly CardRow[];
  /** The list behind the card; «Alle anzeigen» leads there when there are more rows than fit. */
  readonly allHref: string;
  readonly texts?: TodayMessages | undefined;
}

/**
 * The frame every card of «Heute» uses, so that no industry makes an endless list: at most five
 * rows, then «Alle anzeigen». A card without rows says so in one calm line. No count in the title.
 */
export function CardFrame({ title, rows, allHref, texts = todayMessages }: CardFrameProps) {
  const { shown, more } = limitRows(rows);
  return (
    <Section title={title} titleStyle="group">
      {shown.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-4 text-muted shadow-card">
          {texts.card.empty}
        </p>
      ) : (
        <GroupedList label={title}>
          {shown.map((row) => (
            <ListRow key={row.key} title={row.title} subtitle={row.subtitle} href={row.href} />
          ))}
        </GroupedList>
      )}
      {more ? (
        <div className="mt-2">
          <ButtonLink href={allHref} variant="quiet" size="sm">
            {texts.card.all}
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  );
}

export interface FigureTileProps {
  readonly label: string;
  /** The figure as the page formats it; `undefined` means the value is not known (a price, an entry is missing). */
  readonly value: string | undefined;
  readonly unit?: string | undefined;
  readonly hint?: string | undefined;
  readonly tone?: StatTone | undefined;
  readonly href?: string | undefined;
  readonly texts?: TodayMessages | undefined;
}

/** A figure of «Wie steht es». Without a value it says «Fehlt noch» and why, never a zero. */
export function FigureTile({
  label,
  value,
  unit,
  hint,
  tone,
  href,
  texts = todayMessages,
}: FigureTileProps) {
  return value === undefined ? (
    <StatTile
      label={label}
      value={texts.figures.missing}
      hint={hint ?? texts.figures.missingHint}
      href={href}
    />
  ) : (
    <StatTile label={label} value={value} unit={unit} hint={hint} tone={tone} href={href} />
  );
}

export interface FirstStepsProps {
  readonly steps: readonly FirstStep[];
  readonly onDismiss?: (() => void) | undefined;
  readonly texts?: TodayMessages | undefined;
}

/**
 * The first steps of a new business: the few that are still open, each a way to do it. Nothing
 * once all are done, no count and no bar. «Ausblenden» is for a business that chooses not to.
 */
export function FirstSteps({ steps, onDismiss, texts = todayMessages }: FirstStepsProps) {
  const open = openSteps(steps);
  if (open.length === 0) {
    return null;
  }
  return (
    <Section title={texts.steps.title} titleStyle="group" hint={texts.steps.intro}>
      <GroupedList label={texts.steps.title}>
        {open.map((step) => (
          <ListRow
            key={step.id}
            title={step.title}
            subtitle={step.text}
            icon={Circle}
            href={step.href}
          />
        ))}
      </GroupedList>
      {onDismiss === undefined ? null : (
        <div className="mt-2">
          <Button variant="quiet" size="sm" onClick={onDismiss}>
            {texts.steps.dismiss}
          </Button>
        </div>
      )}
    </Section>
  );
}

export interface TodayViewProps {
  /** The cards of the platform and of the industries, already filtered by function and level. */
  readonly cards: readonly TodayItem<ReactNode>[];
  /** The figures; only the first five are drawn. */
  readonly figures: readonly TodayItem<ReactNode>[];
  readonly steps?: readonly FirstStep[] | undefined;
  readonly onDismissSteps?: (() => void) | undefined;
  readonly texts?: TodayMessages | undefined;
}

/**
 * «Heute»: first what is due, in the order of the day, then how it stands, then the first steps
 * of a new business. A day with nothing in it says so in one sentence.
 */
export function TodayView({
  cards,
  figures,
  steps = [],
  onDismissSteps,
  texts = todayMessages,
}: TodayViewProps) {
  const ordered = orderCards(cards);
  const shown = limitFigures(figures);
  const hasSteps = openSteps(steps).length > 0;
  if (ordered.length === 0 && shown.length === 0 && !hasSteps) {
    return <EmptyState icon={Inbox} title={texts.empty.title} text={texts.empty.text} />;
  }
  return (
    <div className="space-y-8">
      {ordered.map((card) => (
        <div key={card.id}>{card.node}</div>
      ))}
      {shown.length === 0 ? null : (
        <Section title={texts.figures.title} titleStyle="group">
          <KpiGrid>
            {shown.map((figure) => (
              <div key={figure.id} className="min-w-0">
                {figure.node}
              </div>
            ))}
          </KpiGrid>
        </Section>
      )}
      <FirstSteps steps={steps} onDismiss={onDismissSteps} texts={texts} />
    </div>
  );
}

/** A frame with a card around free content: for an industry card that is no list. */
export function CardBody({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Section title={title} titleStyle="group">
      <Card>{children}</Card>
    </Section>
  );
}
