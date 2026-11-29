import { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import {
  Button,
  Card,
  Notice,
  Section,
  SegmentedControl,
  SelectField,
  useToast,
} from '@onestrand/ui';
import { alive, fieldSensitivity, type TableDefinition } from '@onestrand/storage';
import { downloadFile } from '@onestrand/web-device';
import { useDevice } from '@onestrand/web-device/web';
import { useAppData } from '../app-data';
import { useShellTexts } from '../config';
import type { DataTools } from '../data-tools';
import { tableLabel } from './common';

export type ExportFormat = 'csv' | 'json';

/**
 * The tables a person may export: those a backup holds, without a table or a field that is
 * `sensitive`. A sensitive table needs a sensitive right and never leaves the app as a plain
 * file from here (TD-155).
 */
export function exportableTables(tables: readonly TableDefinition[]): readonly TableDefinition[] {
  return tables.filter((table) => table.backup && !holdsSensitive(table));
}

/** Whether a table is `sensitive` as a whole or has a `sensitive` field. */
function holdsSensitive(table: TableDefinition): boolean {
  return table.sensitivity === 'sensitive' || Object.values(table.fields).includes('sensitive');
}

/** Whether a backup of these tables would hold sensitive data. */
export function holdsSensitiveData(tables: readonly TableDefinition[]): boolean {
  return tables.some((table) => table.backup && holdsSensitive(table));
}

/**
 * The rows of an export: soft-deleted rows stay out (storage rule 6), and so does every field
 * that is `sensitive`, even where a table slipped through the list.
 */
export function exportRows(
  table: TableDefinition,
  rows: readonly Record<string, unknown>[],
): Record<string, unknown>[] {
  return alive(rows).map((row) =>
    Object.fromEntries(
      Object.entries(row).filter(([field]) => fieldSensitivity(table, field) !== 'sensitive'),
    ),
  );
}

const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

const cell = (value: unknown): string => {
  if (value === undefined || value === null) {
    return '';
  }
  const text =
    typeof value === 'string'
      ? value
      : typeof value === 'number' || typeof value === 'boolean'
        ? String(value)
        : JSON.stringify(value);
  // A cell that starts like a formula would run in a spreadsheet: a quote in front makes it text.
  const safe = /^[=+\-@\t\r]/.test(text) && typeof value === 'string' ? `'${text}` : text;
  return /[",\n\r;]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

/** The rows as CSV: one column for every field that any row has, in the order they first appear. */
export const CSV_SEPARATOR = ';';

export function rowsToCsv(
  rows: readonly Record<string, unknown>[],
  separator: string = CSV_SEPARATOR,
): string {
  const columns: string[] = [];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!columns.includes(key)) {
        columns.push(key);
      }
    }
  }
  const lines = [columns.map((column) => cell(column)).join(separator)];
  for (const row of rows) {
    lines.push(columns.map((column) => cell(row[column])).join(separator));
  }
  // The byte order mark lets a spreadsheet read the umlauts right.
  return `${BYTE_ORDER_MARK}${lines.join('\r\n')}\r\n`;
}

/** «Export»: one table of the business as a CSV or JSON file for the person to keep (SE-13). */
export function ExportSection({ data }: { data: DataTools }) {
  const t = useShellTexts().data;
  const { businessId, today, catalogue } = useAppData();
  const device = useDevice();
  const toast = useToast();
  const tables = useMemo(() => exportableTables(data.tables.tables), [data.tables]);
  const [table, setTable] = useState<string | null>(tables[0]?.name ?? null);
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'bad' | 'warn'; text: string } | null>(null);

  const run = () => {
    if (table === null) {
      return;
    }
    setBusy(true);
    setMessage(null);
    data.backups.exportBackup(data.storage, businessId, { clock: data.clock }).then(
      (document) => {
        setBusy(false);
        const definition = tables.find((entry) => entry.name === table);
        if (definition === undefined) {
          return;
        }
        const rows = exportRows(
          definition,
          ((document.tables as Record<string, unknown[] | undefined>)[table] ?? []) as Record<
            string,
            unknown
          >[],
        );
        if (rows.length === 0) {
          setMessage({ tone: 'warn', text: t.exportEmpty });
          return;
        }
        const body = format === 'csv' ? rowsToCsv(rows) : JSON.stringify(rows, null, 2);
        const file = new File([body], `${table}-${today}.${format}`, {
          type: format === 'csv' ? 'text/csv' : 'application/json',
        });
        if (downloadFile(device, file, file.name)) {
          toast({ text: t.exported, tone: 'ok' });
        } else {
          setMessage({ tone: 'bad', text: t.exportFailed });
        }
      },
      () => {
        setBusy(false);
        setMessage({ tone: 'bad', text: t.exportFailed });
      },
    );
  };

  return (
    <Section title={t.exportTitle} titleStyle="group" hint={t.exportIntro}>
      <Card>
        {tables.length === 0 ? (
          <p className="text-muted">{t.exportNone}</p>
        ) : (
          <div className="space-y-5">
            <SelectField
              label={t.exportTable}
              options={tables.map((entry) => ({
                value: entry.name,
                label: tableLabel(catalogue, entry.name),
              }))}
              value={table}
              onChange={setTable}
            />
            <SegmentedControl
              label={t.exportFormat}
              options={[
                { value: 'csv', label: t.exportCsv },
                { value: 'json', label: t.exportJson },
              ]}
              value={format}
              onChange={setFormat}
            />
            {format === 'csv' ? <p className="text-muted text-sm">{t.exportCsvHint}</p> : null}
            {message === null ? null : <Notice tone={message.tone}>{message.text}</Notice>}
            <Button
              icon={FileDown}
              variant="secondary"
              busy={busy}
              disabled={table === null}
              onClick={run}
            >
              {t.exportAction}
            </Button>
          </div>
        )}
      </Card>
    </Section>
  );
}
