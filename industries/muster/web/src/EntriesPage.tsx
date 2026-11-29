import { BookOpen, Plus } from 'lucide-react';
import { ENTRIES_FEATURE, RIGHT_JOURNAL_READ, musterContract } from '@onestrand-industry/muster';
import { formatSwissDate } from '@onestrand/core';
import { useCan, useErrorText, useQueryResult, useRight } from '@onestrand/shell';
import {
  ButtonLink,
  EmptyState,
  GroupedList,
  ListRow,
  Notice,
  PageHeader,
  Section,
} from '@onestrand/ui';
import { entryPath, NEW_PATH } from './paths';
import { useTexts } from './texts';

/** The list of the journal: the entries in the order the option of the function says. */
export function EntriesPage() {
  const t = useTexts()['muster.list'];
  const result = useQueryResult(musterContract['muster.entries.list'], {});
  const reads = useRight(RIGHT_JOURNAL_READ);
  const operate = useCan(ENTRIES_FEATURE, 'operate');
  const errorText = useErrorText();
  const add = operate ? (
    <ButtonLink href={NEW_PATH} icon={Plus}>
      {t.add}
    </ButtonLink>
  ) : undefined;
  return (
    <>
      <PageHeader title={t.title} subtitle={t.subtitle} actions={add} />
      {!reads ? (
        <Notice tone="info">{t.noRight}</Notice>
      ) : result.status === 'error' ? (
        <Notice tone="bad" title={t.failed}>
          {errorText(result.error)}
        </Notice>
      ) : result.status === 'loading' ? (
        <p className="text-muted">{t.loading}</p>
      ) : result.data.entries.length === 0 ? (
        <EmptyState icon={BookOpen} title={t.emptyTitle} text={t.emptyText} action={add} />
      ) : (
        <Section title={t.title} titleStyle="group">
          <GroupedList label={t.title}>
            {result.data.entries.map((entry) => (
              <ListRow
                key={entry.id}
                title={entry.title}
                subtitle={formatSwissDate(entry.on)}
                href={entryPath(entry.id)}
              />
            ))}
          </GroupedList>
        </Section>
      )}
    </>
  );
}
