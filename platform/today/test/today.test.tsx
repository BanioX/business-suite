import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  CardFrame,
  FigureTile,
  FirstSteps,
  MAX_FIGURES,
  MAX_ROWS,
  MAX_STEPS,
  TodayView,
  limitFigures,
  limitRows,
  openSteps,
  orderCards,
  todayMessages,
  type FirstStep,
  type TodayItem,
} from '../src';

const item = (id: string, band?: TodayItem<string>['band']): TodayItem<string> => ({
  id,
  band,
  node: id,
});

const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    key: `r${String(index)}`,
    title: `Zeile ${String(index + 1)}`,
    href: `/zeile/${String(index)}`,
  }));

const step = (id: string, done: boolean): FirstStep => ({
  id,
  title: `Schritt ${id}`,
  text: 'Text',
  href: `/${id}`,
  done,
});

describe('the order of the day', () => {
  it('puts what is overdue first, then what is due today, then the rest, each in the given order', () => {
    const ordered = orderCards([
      item('later1'),
      item('today1', 'today'),
      item('over1', 'overdue'),
      item('later2', 'later'),
      item('over2', 'overdue'),
    ]);
    expect(ordered.map((card) => card.id)).toEqual([
      'over1',
      'over2',
      'today1',
      'later1',
      'later2',
    ]);
  });

  it('keeps every card and the input as it was', () => {
    const input = [item('a', 'later'), item('b', 'overdue')];
    const copy = [...input];
    expect(orderCards(input)).toHaveLength(2);
    expect(input).toEqual(copy);
  });
});

describe('the limits of S-26', () => {
  it('shows at most five figures, never a sixth', () => {
    const many = Array.from({ length: 8 }, (_, index) => item(`f${String(index)}`));
    expect(limitFigures(many)).toHaveLength(MAX_FIGURES);
    expect(MAX_FIGURES).toBe(5);
    expect(limitFigures(many.slice(0, 3))).toHaveLength(3);
  });

  it('shows at most five rows of a card and says there are more', () => {
    expect(limitRows(rows(8))).toMatchObject({ more: true });
    expect(limitRows(rows(8)).shown).toHaveLength(MAX_ROWS);
    expect(limitRows(rows(5)).more).toBe(false);
    expect(limitRows([])).toEqual({ shown: [], more: false });
  });

  it('shows at most three open steps and none once all are done', () => {
    const all = [
      step('a', false),
      step('b', true),
      step('c', false),
      step('d', false),
      step('e', false),
    ];
    expect(openSteps(all).map((entry) => entry.id)).toEqual(['a', 'c', 'd']);
    expect(MAX_STEPS).toBe(3);
    expect(openSteps([step('a', true)])).toEqual([]);
  });
});

describe('a card', () => {
  it('draws five rows and «Alle anzeigen» that leads to the list', () => {
    render(<CardFrame title="Einsätze" rows={rows(9)} allHref="/einsaetze" />);
    const list = screen.getByRole('list', { name: 'Einsätze' });
    expect(within(list).getAllByRole('link')).toHaveLength(5);
    const all = screen.getByRole('link', { name: todayMessages.card.all });
    expect(all.getAttribute('href')).toBe('/einsaetze');
  });

  it('has no «Alle anzeigen» where everything fits, and says «Nichts offen» without rows', () => {
    const { rerender } = render(<CardFrame title="Einsätze" rows={rows(3)} allHref="/e" />);
    expect(screen.queryByRole('link', { name: todayMessages.card.all })).toBeNull();
    rerender(<CardFrame title="Einsätze" rows={[]} allHref="/e" />);
    expect(screen.getByText(todayMessages.card.empty)).toBeTruthy();
  });
});

describe('a figure', () => {
  it('says that it is missing instead of a zero', () => {
    render(<FigureTile label="Marge" value={undefined} />);
    expect(screen.getByText(todayMessages.figures.missing)).toBeTruthy();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('shows its value and hint', () => {
    render(<FigureTile label="Offen" value="12" hint="Seit Montag" />);
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Seit Montag')).toBeTruthy();
  });
});

describe('the page', () => {
  it('says that nothing is open, without praise', () => {
    render(<TodayView cards={[]} figures={[]} />);
    expect(screen.getByText(todayMessages.empty.title)).toBeTruthy();
    expect(screen.queryByText(/!/)).toBeNull();
  });

  it('draws the cards in the order of the day and no sixth figure', () => {
    render(
      <TodayView
        cards={[item('Später'), item('Überfällig', 'overdue')]}
        figures={Array.from({ length: 7 }, (_, index) => item(`Zahl ${String(index + 1)}`))}
      />,
    );
    const text = document.body.textContent;
    expect(text.indexOf('Überfällig')).toBeLessThan(text.indexOf('Später'));
    expect(screen.getByText('Zahl 5')).toBeTruthy();
    expect(screen.queryByText('Zahl 6')).toBeNull();
    expect(screen.getByRole('heading', { name: todayMessages.figures.title })).toBeTruthy();
  });

  it('shows the open first steps with «Ausblenden» that can be answered', async () => {
    const dismiss = vi.fn();
    render(
      <TodayView
        cards={[]}
        figures={[]}
        steps={[step('a', false), step('b', true)]}
        onDismissSteps={dismiss}
      />,
    );
    expect(screen.getByRole('link', { name: /Schritt a/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Schritt b/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: todayMessages.steps.dismiss }));
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('draws nothing for first steps that are all done', () => {
    const { container } = render(<FirstSteps steps={[step('a', true)]} />);
    expect(container.innerHTML).toBe('');
  });
});
