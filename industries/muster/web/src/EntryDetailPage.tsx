import { useState } from 'react';
import { useParams } from 'react-router';
import { musterContract } from '@onestrand-industry/muster';
import { formatSwissDate } from '@onestrand/core';
import { useQueryResult, useErrorText } from '@onestrand/shell';
import { Button, Card, Notice, PageHeader } from '@onestrand/ui';
import { EntryDocument } from './EntryDocument';
import { LIST_PATH } from './paths';
import { useTexts } from './texts';

/** One entry of the journal, found by the parameter of the address; its document opens from here. */
export function EntryDetailPage() {
  const t = useTexts()['muster.detail'];
  const { entryId } = useParams();
  const result = useQueryResult(musterContract['muster.entries.list'], {});
  const errorText = useErrorText();
  const [open, setOpen] = useState(false);
  const entry =
    result.status === 'ready' ? result.data.entries.find((row) => row.id === entryId) : undefined;
  return (
    <>
      <PageHeader title={t.title} back={{ href: LIST_PATH, label: t.back }} />
      {result.status === 'error' ? (
        <Notice tone="bad">{errorText(result.error)}</Notice>
      ) : result.status === 'ready' && entry === undefined ? (
        <Notice tone="info">{t.gone}</Notice>
      ) : entry === undefined ? null : (
        <>
          <Card>
            <h2 className="text-lg font-semibold">{entry.title}</h2>
            <p className="text-muted">{`${t.day}: ${formatSwissDate(entry.on)}`}</p>
          </Card>
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(true);
            }}
          >
            {t.document}
          </Button>
          <EntryDocument
            entry={entry}
            open={open}
            onClose={() => {
              setOpen(false);
            }}
          />
        </>
      )}
    </>
  );
}
