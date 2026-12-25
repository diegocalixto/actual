import * as monthUtils from '@actual-app/core/shared/months';

import { currencySymbol, formatDigits } from '#components/v2lab/LabStyle';

/**
 * How the screens of this folder write money and days. The separators and the
 * symbol follow the file's own settings; the words are Portuguese, like every
 * text on these screens.
 */

/** "R$ 1.234,56", "−R$ 48,90". */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? '−' : '';
  return `${sign}${currencySymbol()} ${formatDigits(Math.abs(cents))}`;
}

/** Without the cents, for a figure read at a glance: "R$ 1.235". */
export function formatMoneyShort(cents: number): string {
  const sign = cents < 0 ? '−' : '';
  return `${sign}${currencySymbol()} ${wholeDigits(cents)}`;
}

/** The figure alone, for a list under a total: "1.234,56", or "1.235". */
export function formatPlain(cents: number, isShort = false): string {
  const sign = cents < 0 ? '−' : '';
  return `${sign}${isShort ? wholeDigits(cents) : formatDigits(Math.abs(cents))}`;
}

function wholeDigits(cents: number): string {
  const digits = formatDigits(Math.round(Math.abs(cents) / 100) * 100);
  return digits.replace(/\D\d{2}$/, '');
}

function toDate(day: string): Date {
  return monthUtils.parseDate(day);
}

const DAY = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
});
const MONTH = new Intl.DateTimeFormat('pt-BR', { month: 'long' });
const SHORT_MONTH = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const TIME = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
});

/** "23 dez". */
export function formatDay(day: string): string {
  return DAY.format(toDate(day)).replace(/ de |\./g, match =>
    match === '.' ? '' : ' ',
  );
}

/** "hoje", "ontem", "amanhã", else "23 dez". */
export function formatNearDay(
  day: string,
  today: string,
  words: { today: string; yesterday: string; tomorrow: string },
): string {
  switch (monthUtils.differenceInCalendarDays(day, today)) {
    case 0:
      return words.today;
    case -1:
      return words.yesterday;
    case 1:
      return words.tomorrow;
    default:
      return formatDay(day);
  }
}

/** "dezembro". */
export function formatMonth(month: string): string {
  return MONTH.format(toDate(`${month}-01`));
}

/** "dez". */
export function formatShortMonth(month: string): string {
  return SHORT_MONTH.format(toDate(`${month}-01`)).replace('.', '');
}

/** "05:16". */
export function formatTime(instant: number): string {
  return TIME.format(new Date(instant));
}

/** The calendar day an instant falls on, here. */
export function dayOfInstant(instant: number): string {
  return monthUtils.dayFromDate(new Date(instant));
}

/** Starts a sentence: "dezembro" → "Dezembro". */
export function sentence(text: string): string {
  return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
}
