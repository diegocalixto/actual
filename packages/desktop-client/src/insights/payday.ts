import * as monthUtils from '@actual-app/core/shared/months';

import { firstBusinessDay } from './businessDays';
import type { Entry } from './entries';

export type Payday = {
  date: string;
  /** What it usually comes to. */
  amount: number;
  daysLeft: number;
  /** Its day went by and no bank has listed it yet. */
  isLate: boolean;
};

/** A salary seen once is an income; twice, it is a salary. */
const MIN_MONTHS = 2;
/** Paid on one day and listed days later, it is still this month's. */
const DAYS_TO_LIST = 4;

/**
 * When the next salary should land and what it should be, read off the ones
 * before. Paid on the first business day, the date follows the calendar;
 * otherwise it is the same day as last time.
 *
 * `known` is the last day the banks were read. A payday that came after it is
 * neither late nor ahead: it may well have landed, so there is no count.
 */
export function nextPayday(
  entries: readonly Entry[],
  salaryCategories: ReadonlySet<string>,
  today: string,
  known = today,
): Payday | null {
  // A month's salary can arrive in parts; the day it lands is the biggest's.
  const months = new Map<
    string,
    { date: string; biggest: number; sum: number }
  >();
  for (const entry of entries) {
    if (
      entry.amount <= 0 ||
      entry.category === null ||
      !salaryCategories.has(entry.category) ||
      entry.date > today
    ) {
      continue;
    }
    const month = entry.date.slice(0, 7);
    const seen = months.get(month);
    if (!seen || entry.amount > seen.biggest) {
      months.set(month, {
        date: entry.date,
        biggest: entry.amount,
        sum: (seen?.sum ?? 0) + entry.amount,
      });
    } else {
      seen.sum += entry.amount;
    }
  }
  if (months.size < MIN_MONTHS) {
    return null;
  }

  const paid = [...months.values()].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const last = paid[0];
  // A job that ended is not a payday to count down to.
  if (monthUtils.differenceInCalendarDays(today, last.date) > 45) {
    return null;
  }

  const followsCalendar = paid
    .slice(0, 4)
    .every(({ date }) => date === firstBusinessDay(date.slice(0, 7)));
  let date = sameDayNextMonth(last.date);
  if (followsCalendar) {
    const due = firstBusinessDay(today.slice(0, 7));
    const isAwaited =
      due > last.date && monthUtils.addDays(due, DAYS_TO_LIST) >= known;
    date = isAwaited
      ? due
      : firstBusinessDay(monthUtils.addMonths(today.slice(0, 7), 1));
  }

  if (known < date && date <= today) {
    return null;
  }

  // The middle one: a month with a bonus says nothing about the next.
  const amounts = paid
    .slice(0, 5)
    .map(({ sum }) => sum)
    .sort((a, b) => a - b);
  return {
    date,
    amount: amounts[Math.floor((amounts.length - 1) / 2)],
    daysLeft: Math.max(0, monthUtils.differenceInCalendarDays(date, today)),
    isLate: date < known,
  };
}

/** The 31st becomes the 28th in February, not the 3rd of March. */
export function sameDayNextMonth(day: string, months = 1): string {
  const month = monthUtils.addMonths(day.slice(0, 7), months);
  const last = monthUtils.lastDayOfMonth(month);
  const same = `${month}-${day.slice(8, 10)}`;
  return same <= last ? same : last;
}
