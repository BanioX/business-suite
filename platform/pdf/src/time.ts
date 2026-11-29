import { PdfError } from './errors';
import { HOME_TIME_ZONE, formatSwissDate, toLocalDate } from '@onestrand/core';

const CLOCK = new Intl.DateTimeFormat('en-GB', {
  timeZone: HOME_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * A moment (ISO-UTC, as the data keeps it) as it stands on paper: Europe/Zurich, «28.11.2026, 14:05».
 * The data keeps the UTC moment; only the paper shows Swiss local time. A text that is no moment
 * throws `PdfError` (`bad_input`).
 */
export function formatSwissDateTime(instant: string): string {
  const moment = new Date(instant);
  if (Number.isNaN(moment.getTime())) {
    throw new PdfError('bad_input', 'A moment on paper needs an ISO date and time');
  }
  return `${formatSwissDate(toLocalDate(moment))}, ${CLOCK.format(moment)}`;
}
