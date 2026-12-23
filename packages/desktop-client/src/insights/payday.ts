import * as monthUtils from '@actual-app/core/shared/months';

import { firstBusinessDay } from './businessDays';
import type { Entry } from './entries';

export type Payday = {
  date: string;
  /** What it usually comes to. */
  amount: number;
  daysLeft: number;
};

/** A salary seen once is an income; twice, it is a salary. */
const MIN_MONTHS = 2;

/**
 * When the next salary should land and what it should be, read off the ones
 * before. Paid on the first business day, the date follows the calendar;
 * otherwise it is the same day as last time.
 */
export function nextPayday(
  entries: readonly Entry[],
  salaryCategories: ReadonlySet<string>,
  today: string,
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
  let date: string;
  if (followsCalendar) {
    date = firstBusinessDay(today.slice(0, 7));
    if (date <= last.date || date < today) {
      date = firstBusinessDay(monthUtils.addMonths(today.slice(0, 7), 1));
    }
  } else {
    date = sameDayNextMonth(last.date);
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
  };
}

/** The 31st becomes the 28th in February, not the 3rd of March. */
export function sameDayNextMonth(day: string, months = 1): string {
  const month = monthUtils.addMonths(day.slice(0, 7), months);
  const last = monthUtils.lastDayOfMonth(month);
  const same = `${month}-${day.slice(8, 10)}`;
  return same <= last ? same : last;
}
