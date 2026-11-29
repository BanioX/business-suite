/**
 * A text that starts like a formula (`=`, `+`, `-`, `@`, a tab, a carriage return) is calculated by
 * a spreadsheet that opens the file. An apostrophe in front turns it back into text. Numbers are
 * not texts: a negative number stays a number.
 */
const FORMULA_START = /^[=+\-@\t\r]/;

/** One cell as text: nothing is empty, a nested value is JSON, the rest is what it says. */
function cell(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value === 'string') {
    return FORMULA_START.test(value) ? `'${value}` : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
  }
  return JSON.stringify(value);
}

/** RFC 4180: a cell with a comma, a quote or a line break is quoted, and a quote is doubled. */
function escape(text: string): string {
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Rows as CSV: the columns are the fields of the rows in the order they first appear, one line
 * per row, lines end with a line feed. An empty table gives no text at all.
 */
export function toCsv(rows: readonly Readonly<Record<string, unknown>>[]): string {
  const columns: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        columns.push(key);
      }
    }
  }
  if (columns.length === 0) {
    return '';
  }
  const lines = [columns.map(escape).join(',')];
  for (const row of rows) {
    lines.push(columns.map((column) => escape(cell(row[column]))).join(','));
  }
  return `${lines.join('\n')}\n`;
}
