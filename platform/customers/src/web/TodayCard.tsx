import { formatSwissDate } from '@onestrand/core';
import { useQuery, useToday } from '@onestrand/shell';
import { CardFrame } from '@onestrand/today';
import { customersContract } from '../contract';
import { customerPath, displayName, LIST_PATH, useTexts } from './texts';

/** The card in «Heute»: the next steps due today or overdue, earliest first. */
export function TodayCard() {
  const t = useTexts()['customers.today'];
  const today = useToday();
  const data = useQuery(customersContract['customers.dueSteps'], { until: today });
  const rows = (data?.steps ?? []).map((step) => ({
    key: step.customerId,
    title: `${displayName(step)}: ${step.nextStep.title}`,
    subtitle: formatSwissDate(step.nextStep.due),
    href: customerPath(step.customerId),
  }));
  return <CardFrame title={t.title} rows={rows} allHref={LIST_PATH} />;
}
