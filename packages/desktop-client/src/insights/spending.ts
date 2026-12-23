import {
  computeTotals,
  UNCATEGORIZED_ID,
} from '@actual-app/core/shared/month-indicators';
import type {
  IndicatorCategories,
  IndicatorTotals,
} from '@actual-app/core/shared/month-indicators';
import * as monthUtils from '@actual-app/core/shared/months';

import type { Entry } from './entries';

/**
 * Where a month's money went, and whether that is usual.
 *
 * The totals come from `computeTotals`, the one place that knows what counts;
 * this module only groups the same entries the way a person asks about them:
 * by category, and by the place inside each.
 */

export type PlaceSpending = {
  /** The payee's id, or a stand-in for entries without one. */
  key: string;
  name: string | null;
  /** Positive, refunds already taken off. */
  amount: number;
  /** Newest first. */
  entries: Entry[];
};

export type CategorySpending = {
  /** A category's id, or `UNCATEGORIZED_ID`. */
  id: string;
  name: string | null;
  amount: number;
  entries: Entry[];
  places: PlaceSpending[];
};

export type MonthSpending = {
  month: string;
  totals: IndicatorTotals;
  /** What took money, biggest first. */
  categories: CategorySpending[];
  /** What gave back more than it took: a refund of another month's purchase. */
  credits: CategorySpending[];
  /** Every place, across the categories. */
  places: PlaceSpending[];
  isEmpty: boolean;
};

const NO_PAYEE = 'no-payee';

export function monthOf(entry: Entry): string {
  return entry.date.slice(0, 7);
}

function isSpending(entry: Entry, categories: IndicatorCategories): boolean {
  const kind = categories.kindOf(entry.category);
  return kind === 'expense' || (kind === 'uncategorized' && entry.amount < 0);
}

function groupPlaces(entries: readonly Entry[]): PlaceSpending[] {
  const places = new Map<string, PlaceSpending>();
  for (const entry of entries) {
    const key = entry.payee ?? NO_PAYEE;
    const place = places.get(key) ?? {
      key,
      name: entry.payeeName,
      amount: 0,
      entries: [],
    };
    place.amount -= entry.amount;
    place.entries.push(entry);
    places.set(key, place);
  }
  return [...places.values()]
    .filter(place => place.amount !== 0)
    .sort((a, b) => b.amount - a.amount);
}

export function spendingOfMonth(
  entries: readonly Entry[],
  month: string,
  categories: IndicatorCategories,
): MonthSpending {
  const own = entries.filter(entry => monthOf(entry) === month);
  const spending = own.filter(entry => isSpending(entry, categories));

  const byCategory = new Map<string, Entry[]>();
  for (const entry of spending) {
    const isKnown = categories.kindOf(entry.category) === 'expense';
    const id = isKnown && entry.category ? entry.category : UNCATEGORIZED_ID;
    byCategory.set(id, [...(byCategory.get(id) ?? []), entry]);
  }
  const all = [...byCategory].map(([id, list]) => ({
    id,
    name: id === UNCATEGORIZED_ID ? null : categories.nameOf(id),
    amount: list.reduce((sum, entry) => sum - entry.amount, 0),
    entries: list,
    places: groupPlaces(list),
  }));

  return {
    month,
    totals: computeTotals(
      own.map(entry => ({
        key: month,
        category: entry.category,
        amount: entry.amount,
      })),
      categories,
    ),
    categories: all
      .filter(category => category.amount > 0)
      .sort((a, b) => b.amount - a.amount),
    credits: all
      .filter(category => category.amount < 0)
      .sort((a, b) => a.amount - b.amount),
    places: groupPlaces(spending).filter(place => place.amount > 0),
    isEmpty: own.length === 0,
  };
}

export type Usual = {
  /** The months averaged, newest first. */
  months: string[];
  /** What was usually spent by this day of the month. */
  total: number;
  byCategory: Map<string, number>;
};

/** Three months is recent enough to be about now and long enough to even out. */
const USUAL_MONTHS = 3;

/** An account whose first entry is this early in a month has all of it. */
const EARLY_DAY = '05';
/** Accounts that joined this soon after the first are part of the start. */
const START_DAYS = 45;

/**
 * The first month the file holds whole. The one the records begin in is short
 * by an unknown amount and would drag every average down; and since each bank
 * hands over a different stretch of the past, the records begin when the last
 * of the first accounts does.
 */
export function firstWholeMonth(entries: readonly Entry[]): string | null {
  const firsts = new Map<string, string>();
  for (const { account, date } of entries) {
    const first = firsts.get(account);
    if (first === undefined || date < first) {
      firsts.set(account, date);
    }
  }
  const dates = [...firsts.values()].sort();
  if (dates.length === 0) {
    return null;
  }
  const limit = monthUtils.addDays(dates[0], START_DAYS);
  return dates
    .filter(date => date <= limit)
    .map(date =>
      date.slice(8, 10) <= EARLY_DAY
        ? date.slice(0, 7)
        : monthUtils.addMonths(date.slice(0, 7), 1),
    )
    .reduce((latest, month) => (month > latest ? month : latest));
}

/**
 * What the months before usually came to. For the month under way they are read
 * only up to the same day: against three whole months, the 5th always looks
 * like a good month and the 28th never does.
 */
export function usualSpending(
  entries: readonly Entry[],
  month: string,
  /** The last day the entries cover: today, while the banks are being read. */
  known: string,
  categories: IndicatorCategories,
): Usual | null {
  const first = firstWholeMonth(entries);
  // Of a month the banks have not told about yet there is nothing to compare.
  if (first === null || month > known.slice(0, 7)) {
    return null;
  }
  const lastDay = month === known.slice(0, 7) ? known.slice(8, 10) : '31';
  const months: string[] = [];
  for (let back = 1; back <= USUAL_MONTHS; back++) {
    const previous = monthUtils.subMonths(month, back);
    if (previous >= first) {
      months.push(previous);
    }
  }
  if (months.length === 0) {
    return null;
  }

  let total = 0;
  const byCategory = new Map<string, number>();
  for (const previous of months) {
    const spent = spendingOfMonth(
      entries.filter(
        entry =>
          monthOf(entry) === previous && entry.date.slice(8, 10) <= lastDay,
      ),
      previous,
      categories,
    );
    total += spent.totals.spending;
    for (const { id, amount } of [...spent.categories, ...spent.credits]) {
      byCategory.set(id, (byCategory.get(id) ?? 0) + amount);
    }
  }
  for (const [id, amount] of byCategory) {
    byCategory.set(id, Math.round(amount / months.length));
  }
  return { months, total: Math.round(total / months.length), byCategory };
}

/** The months to choose from, oldest first, ending on the current one. */
export function monthsAvailable(
  entries: readonly Entry[],
  today: string,
  count: number,
): string[] {
  const current = today.slice(0, 7);
  const earliest = entries.reduce(
    (first, entry) => (monthOf(entry) < first ? monthOf(entry) : first),
    current,
  );
  const months: string[] = [];
  for (let back = count - 1; back >= 0; back--) {
    const month = monthUtils.subMonths(current, back);
    if (month >= earliest) {
      months.push(month);
    }
  }
  return months;
}
