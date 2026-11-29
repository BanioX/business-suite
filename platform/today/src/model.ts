/**
 * What «Heute» shows, as rules (P-32). Pure and tested: the page only lays out what these
 * functions let through. Three limits come from S-26 and are kept here, not in a page:
 * a card shows a handful of rows and then «Alle anzeigen», «Wie steht es» has at most five
 * figures, and the first steps are few and can be hidden. No counter, no praise.
 */

/** Rows a card shows before it sends the person to its list. */
export const MAX_ROWS = 5;
/** Figures under «Wie steht es». */
export const MAX_FIGURES = 5;
/** First steps shown at once. */
export const MAX_STEPS = 3;

/** How soon a card matters: what is overdue, then what is due today, then the rest of the day. */
export const BANDS = ['overdue', 'today', 'later'] as const;
export type Band = (typeof BANDS)[number];

/** A card or a figure of «Heute»: its id, how soon it matters, and what draws it. */
export interface TodayItem<TNode> {
  readonly id: string;
  readonly band?: Band | undefined;
  readonly node: TNode;
}

/**
 * The cards in the order of the day: overdue first, then due today, then the rest, each band
 * in the order the entries were given (the industries in the order of the edition). An entry
 * without a band is «later». Nothing is dropped and the input stays as it is.
 */
export function orderCards<TNode>(cards: readonly TodayItem<TNode>[]): TodayItem<TNode>[] {
  const rank = (card: TodayItem<TNode>) => BANDS.indexOf(card.band ?? 'later');
  return cards
    .map((card, index) => ({ card, index }))
    .sort((a, b) => rank(a.card) - rank(b.card) || a.index - b.index)
    .map(({ card }) => card);
}

/** The first `MAX_FIGURES` figures; a sixth is never shown, however many are given. */
export function limitFigures<TNode>(figures: readonly TodayItem<TNode>[]): TodayItem<TNode>[] {
  return figures.slice(0, MAX_FIGURES);
}

/** What a card shows: at most `MAX_ROWS` rows, and whether there are more behind «Alle anzeigen». */
export function limitRows<TRow>(rows: readonly TRow[]): { shown: TRow[]; more: boolean } {
  return { shown: rows.slice(0, MAX_ROWS), more: rows.length > MAX_ROWS };
}

/** A first step of a new business: done once its work is done. */
export interface FirstStep {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly href: string;
  readonly done: boolean;
}

/** The steps still open, at most `MAX_STEPS`; nothing once all are done. No count of what is done. */
export function openSteps(steps: readonly FirstStep[]): FirstStep[] {
  return steps.filter((step) => !step.done).slice(0, MAX_STEPS);
}
