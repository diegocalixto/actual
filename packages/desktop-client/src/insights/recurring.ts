import { chargeKey } from '@actual-app/core/shared/autopilot/journal';
import * as monthUtils from '@actual-app/core/shared/months';

import { readInstallment } from './entries';
import type { Entry } from './entries';
import { sameDayNextMonth } from './payday';

/**
 * What is charged every month, read off the charges themselves.
 *
 * A reminder kept by hand goes wrong the first time a price changes or a
 * service is cancelled, and then has to be corrected for ever. The charges
 * already say all of it: what repeats, when it last came, what it costs now
 * and whether it stopped coming.
 */

export type ChargeStatus =
  /** Came this cycle, or is not due yet. */
  | 'active'
  /** Due and not listed yet: it may still come. */
  | 'due'
  /** Seen once, recently, in a category of subscriptions. */
  | 'new'
  /** Did not come when it should have. */
  | 'stopped';

export type RecurringCharge = {
  /** Stable while its charges are in the file. */
  id: string;
  /** What the user calls it, else who charges it. */
  name: string | null;
  /** Who charges it, when `name` is the user's own. */
  billedBy: string | null;
  payee: string;
  category: string | null;
  /** Where it was last charged. */
  account: string;
  /** The last charge, positive. */
  amount: number;
  /** The charge before it, when the price moved. */
  previousAmount: number | null;
  lastDate: string;
  nextDate: string;
  status: ChargeStatus;
  /** Its day went by, and the bank was read since. */
  isLate: boolean;
  /** Another one just like it is charged on another account. */
  isDoubled: boolean;
  /** Newest first. */
  charges: Entry[];
};

export type InstallmentPlan = {
  id: string;
  name: string | null;
  account: string;
  /** One installment, positive. */
  amount: number;
  paid: number;
  total: number;
  /** Still to come, positive. */
  remaining: number;
  nextDate: string;
  /** See `RecurringCharge`. */
  isLate: boolean;
};

export type Commitments = {
  charges: RecurringCharge[];
  installments: InstallmentPlan[];
  /** What the active charges come to in a month, positive. */
  monthlyTotal: number;
};

/** A month between charges, give or take a weekend. */
const MIN_GAP = 24;
const MAX_GAP = 37;
/** One month the bank or the service skipped. */
const MAX_SKIPPED_GAP = 68;
/** Below this the exchange rate is the only thing that moved. */
const PRICE_CHANGE = 0.08;
/** After this many days without coming, it is not late, it is over. */
const DAYS_LATE = 12;
/** A stopped charge stays listed this long, so the user sees that it did. */
const DAYS_STOPPED = 75;

/**
 * Categories whose spending is agreed on once and charged every month. Found
 * by name, like the icons: a file that calls them something else shows fewer
 * recurring charges, never wrong ones.
 */
const COMMITMENT_NAME =
  /assinatura|streaming|software|telefon|celular|internet|academia|seguro|plano|financiament|empr[eé]stimo|moradia|aluguel|condom[ií]nio|energia|[aá]gua|educa|escola|curso|mensalidade|subscri|insurance|phone|rent\b|mortgage|gym/i;
/** Those where even the first charge is the start of a series. */
const SUBSCRIPTION_NAME = /assinatura|streaming|subscri/i;

export function isCommitment(categoryName: string | null): boolean {
  return categoryName !== null && COMMITMENT_NAME.test(categoryName);
}

const gap = (later: Entry, earlier: Entry) =>
  monthUtils.differenceInCalendarDays(later.date, earlier.date);

function ratio(a: Entry, b: Entry): number {
  const [small, big] = [Math.abs(a.amount), Math.abs(b.amount)].sort(
    (x, y) => x - y,
  );
  return big === 0 ? 1 : small / big;
}

/**
 * Splits one place's charges into series, one per subscription: a store that
 * bills three services sends three amounts on three days. Closest amount
 * first; a series left without a pair may then take a charge of another
 * amount that comes a month later, which is what a new price looks like.
 */
function chainCharges(charges: readonly Entry[]): Entry[][] {
  const chains: Entry[][] = [];
  const oldestFirst = [...charges].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );
  for (const charge of oldestFirst) {
    const candidates = chains
      .filter(chain => {
        const last = chain[chain.length - 1];
        const days = gap(charge, last);
        return (
          (days >= MIN_GAP && days <= MAX_GAP && ratio(charge, last) >= 0.8) ||
          (days > MAX_GAP &&
            days <= MAX_SKIPPED_GAP &&
            days >= 2 * MIN_GAP &&
            ratio(charge, last) >= 0.92)
        );
      })
      .sort(
        (a, b) =>
          ratio(charge, b[b.length - 1]) - ratio(charge, a[a.length - 1]),
      );
    if (candidates.length > 0) {
      candidates[0].push(charge);
    } else {
      chains.push([charge]);
    }
  }

  // A new price: one series ends and another starts a month later.
  for (const chain of [...chains]) {
    const last = chain[chain.length - 1];
    const next = chains.find(
      other =>
        other !== chain &&
        gap(other[0], last) >= MIN_GAP &&
        gap(other[0], last) <= MAX_GAP &&
        ratio(other[0], last) >= 0.3,
    );
    if (next && chain.length >= 2) {
      chain.push(...next);
      chains.splice(chains.indexOf(next), 1);
    }
  }
  return chains;
}

function statusOf(chain: readonly Entry[], late: number): ChargeStatus {
  if (late > DAYS_LATE) {
    return 'stopped';
  }
  if (chain.length === 1) {
    return 'new';
  }
  return late > 0 ? 'due' : 'active';
}

export function findCommitments(
  entries: readonly Entry[],
  nameOf: (categoryId: string) => string | null,
  today: string,
  /** What the user calls a charge, by `chargeKey`. */
  givenNames: Readonly<Record<string, string>> = {},
  /**
   * The last day each account can speak for. A charge is late when the bank
   * was read and did not list it, not when the bank was not read.
   */
  knownUntil: (accountId: string) => string = () => today,
): Commitments {
  const byPlace = new Map<string, Entry[]>();
  const plans: Array<{ payee: string; total: number; entries: Entry[] }> = [];
  for (const entry of entries) {
    if (entry.amount >= 0 || entry.payee === null || entry.date > today) {
      continue;
    }
    const installment = readInstallment(entry.notes);
    if (installment) {
      // Two plans at one shop differ in the number of parts or in the amount,
      // which within one plan only moves by the cents left over.
      const plan = plans.find(
        ({ payee, total, entries: [part] }) =>
          payee === entry.payee &&
          total === installment.total &&
          ratio(part, entry) >= 0.99,
      );
      if (plan) {
        plan.entries.push(entry);
      } else {
        plans.push({
          payee: entry.payee,
          total: installment.total,
          entries: [entry],
        });
      }
      continue;
    }
    const name = entry.category === null ? null : nameOf(entry.category);
    if (isCommitment(name)) {
      byPlace.set(entry.payee, [...(byPlace.get(entry.payee) ?? []), entry]);
    }
  }

  const charges: RecurringCharge[] = [];
  for (const [payee, list] of byPlace) {
    for (const chain of chainCharges(list)) {
      const newest = [...chain].reverse();
      const [last, before] = newest;
      const name = last.category === null ? null : nameOf(last.category);
      if (chain.length === 1 && !SUBSCRIPTION_NAME.test(name ?? '')) {
        continue;
      }
      const nextDate = sameDayNextMonth(last.date);
      const daysLate = monthUtils.differenceInCalendarDays(
        knownUntil(last.account),
        nextDate,
      );
      const status = statusOf(chain, daysLate);
      if (
        status === 'stopped' &&
        (chain.length === 1 || daysLate > DAYS_STOPPED)
      ) {
        continue;
      }
      // A name outlives a new price: any charge of the series may carry it.
      const givenName =
        newest
          .map(({ amount }) => givenNames[chargeKey(payee, amount)])
          .find(Boolean) ?? null;
      const hasNewPrice =
        before !== undefined && ratio(last, before) < 1 - PRICE_CHANGE;
      charges.push({
        id: chain[0].id,
        name: givenName ?? last.payeeName,
        billedBy: givenName === null ? null : last.payeeName,
        payee,
        category: last.category,
        account: last.account,
        amount: -last.amount,
        previousAmount: hasNewPrice ? -before.amount : null,
        lastDate: last.date,
        nextDate,
        status,
        isLate: daysLate > 0,
        isDoubled: false,
        charges: newest,
      });
    }
  }
  for (const charge of charges) {
    charge.isDoubled = charges.some(
      other =>
        other !== charge &&
        charge.status !== 'stopped' &&
        other.status !== 'stopped' &&
        other.payee === charge.payee &&
        other.account !== charge.account &&
        Math.abs(other.amount - charge.amount) <= charge.amount * 0.03 &&
        Math.abs(
          monthUtils.differenceInCalendarDays(other.lastDate, charge.lastDate),
        ) <= 10,
    );
  }

  const installments: InstallmentPlan[] = [];
  const partOf = (entry: Entry) => readInstallment(entry.notes)?.number ?? 0;
  for (const { total, entries: parts } of plans) {
    const [last] = [...parts].sort((a, b) => partOf(b) - partOf(a));
    const number = partOf(last);
    const nextDate = sameDayNextMonth(last.date);
    const daysLate = monthUtils.differenceInCalendarDays(
      knownUntil(last.account),
      nextDate,
    );
    // A plan that stopped being listed halfway was paid off or refunded.
    if (number >= total || daysLate > MAX_GAP) {
      continue;
    }
    installments.push({
      id: last.id,
      name: last.payeeName,
      account: last.account,
      amount: -last.amount,
      paid: number,
      total,
      remaining: -last.amount * (total - number),
      nextDate,
      isLate: daysLate > 0,
    });
  }

  const order: Record<ChargeStatus, number> = {
    due: 0,
    active: 0,
    new: 0,
    stopped: 1,
  };
  charges.sort(
    (a, b) =>
      order[a.status] - order[b.status] ||
      a.nextDate.localeCompare(b.nextDate) ||
      b.amount - a.amount,
  );
  installments.sort((a, b) => a.nextDate.localeCompare(b.nextDate));

  return {
    charges,
    installments,
    monthlyTotal: charges
      .filter(charge => charge.status !== 'stopped')
      .reduce((sum, charge) => sum + charge.amount, 0),
  };
}

export type Upcoming = {
  id: string;
  name: string | null;
  category: string | null;
  date: string;
  amount: number;
  isLate: boolean;
  installment: { number: number; total: number } | null;
};

/** What should be charged next, soonest first. */
export function upcomingCharges(
  { charges, installments }: Commitments,
  today: string,
  days: number,
): Upcoming[] {
  const until = monthUtils.addDays(today, days);
  return [
    ...charges
      .filter(charge => charge.status !== 'stopped' && charge.nextDate <= until)
      .map(charge => ({
        id: charge.id,
        name: charge.name,
        category: charge.category,
        date: charge.nextDate,
        amount: charge.amount,
        isLate: charge.isLate,
        installment: null,
      })),
    ...installments
      .filter(plan => plan.nextDate <= until)
      .map(plan => ({
        id: plan.id,
        name: plan.name,
        category: null,
        date: plan.nextDate,
        amount: plan.amount,
        isLate: plan.isLate,
        installment: { number: plan.paid + 1, total: plan.total },
      })),
  ].sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
}
