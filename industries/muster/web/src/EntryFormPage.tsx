import { useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router';
import { musterContract } from '@onestrand-industry/muster';
import type { LocalDate } from '@onestrand/core';
import { useCommand, useErrorText, useToday } from '@onestrand/shell';
import { Button, DateField, Notice, PageHeader, TextField, useToast } from '@onestrand/ui';
import { LIST_PATH } from './paths';
import { useTexts } from './texts';

/** «＋ Erfassen»: one entry for a calendar day, written through the command of the contract. */
export function EntryFormPage() {
  const t = useTexts()['muster.form'];
  const today = useToday();
  const run = useCommand();
  const errorText = useErrorText();
  const toast = useToast();
  const navigate = useNavigate();
  const [on, setOn] = useState<LocalDate | null>(today);
  const [title, setTitle] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const text = title.trim();
    if (text === '' || on === null) {
      setProblem(t.missing);
      return;
    }
    setBusy(true);
    run(musterContract['muster.entries.add'], { on, title: text }).then(
      () => {
        toast({ text: t.saved, tone: 'ok' });
        void navigate(LIST_PATH);
      },
      (error: unknown) => {
        setBusy(false);
        setProblem(errorText(error));
      },
    );
  };

  return (
    <>
      <PageHeader title={t.title} back={{ href: LIST_PATH, label: t.back }} />
      <form noValidate className="space-y-4" onSubmit={submit}>
        <DateField label={t.day} value={on} onChange={setOn} required />
        <TextField
          label={t.what}
          hint={t.whatHint}
          value={title}
          onChange={setTitle}
          maxLength={200}
          required
        />
        {problem !== null && <Notice tone="bad">{problem}</Notice>}
        <Button type="submit" busy={busy}>
          {t.save}
        </Button>
      </form>
    </>
  );
}
