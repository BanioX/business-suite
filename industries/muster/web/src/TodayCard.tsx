import { musterContract, RIGHT_JOURNAL_READ } from '@onestrand-industry/muster';
import { formatSwissDate } from '@onestrand/core';
import { useQuery, useRight } from '@onestrand/shell';
import { CardFrame } from '@onestrand/today';
import { useToday } from '@onestrand/shell';
import { entryPath, LIST_PATH } from './paths';
import { useTexts } from './texts';

/** The card in «Heute»: the entries of today, at most five rows, then «Alle anzeigen». */
export function TodayCard() {
  const t = useTexts()['muster.today'];
  const today = useToday();
  const reads = useRight(RIGHT_JOURNAL_READ);
  const data = useQuery(musterContract['muster.entries.list'], {}, { enabled: reads });
  if (!reads) {
    return <p className="text-muted">{t.hidden}</p>;
  }
  const rows = (data?.entries ?? [])
    .filter((entry) => entry.on === today)
    .map((entry) => ({
      key: entry.id,
      title: entry.title,
      subtitle: formatSwissDate(entry.on),
      href: entryPath(entry.id),
    }));
  return <CardFrame title={t.title} rows={rows} allHref={LIST_PATH} />;
}
