import { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { formatSwissDate } from '@onestrand/core';
import { useCan, useErrorText, useQueryResult } from '@onestrand/shell';
import {
  ButtonLink,
  EmptyState,
  GroupedList,
  ListRow,
  Notice,
  PageHeader,
  TextField,
} from '@onestrand/ui';
import { customersContract } from '../contract';
import { CUSTOMERS_FEATURE } from '../entries';
import { customerPath, displayName, NEW_PATH, useTexts } from './texts';

/** The page of the place «Kundschaft»: everyone the business works for, with a search. */
export function CustomersPage() {
  const t = useTexts()['customers.list'];
  const [search, setSearch] = useState('');
  const result = useQueryResult(customersContract['customers.list'], { search });
  const operate = useCan(CUSTOMERS_FEATURE, 'operate');
  const errorText = useErrorText();
  const add = operate ? (
    <ButtonLink href={NEW_PATH} icon={Plus}>
      {t.add}
    </ButtonLink>
  ) : undefined;
  const searching = search.trim() !== '';
  return (
    <>
      <PageHeader title={t.title} actions={add} />
      <div className="mb-4">
        <TextField
          label={t.search}
          hideLabel
          placeholder={t.searchHint}
          value={search}
          onChange={setSearch}
          maxLength={120}
        />
      </div>
      {result.status === 'error' ? (
        <Notice tone="bad" title={t.failed}>
          {errorText(result.error)}
        </Notice>
      ) : result.status === 'loading' ? (
        <p className="text-muted">{t.loading}</p>
      ) : result.data.customers.length === 0 ? (
        searching ? (
          <p className="text-muted">{t.noMatch}</p>
        ) : (
          <EmptyState icon={Users} title={t.emptyTitle} text={t.emptyText} action={add} />
        )
      ) : (
        <GroupedList label={t.title}>
          {result.data.customers.map((customer) => (
            <ListRow
              key={customer.id}
              title={displayName(customer)}
              subtitle={
                customer.nextStep === undefined
                  ? [customer.address?.city, customer.phone].filter(Boolean).join(' · ')
                  : `${t.due}: ${customer.nextStep.title}, ${formatSwissDate(customer.nextStep.due)}`
              }
              href={customerPath(customer.id)}
            />
          ))}
        </GroupedList>
      )}
    </>
  );
}
