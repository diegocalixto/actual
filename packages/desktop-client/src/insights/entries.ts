import { isPixOnCreditDeposit } from '@actual-app/core/shared/autopilot/bank-entry';
import { INDICATOR_SCOPE } from '@actual-app/core/shared/month-indicators';
import * as monthUtils from '@actual-app/core/shared/months';
import type { Query } from '@actual-app/core/shared/query';
import { q } from '@actual-app/core/shared/query';

/**
 * One movement of real money: a purchase, a bill, an income. Transfers between
 * the file's own accounts, opening balances and accounts outside the budget
 * are left out by the query, under the same scope Relatórios counts with, so
 * no screen built on these can count something the others do not.
 */
export type Entry = {
  id: string;
  /** `YYYY-MM-DD` */
  date: string;
  /** Integer minor units, negative for an outflow. */
  amount: number;
  account: string;
  category: string | null;
  payee: string | null;
  payeeName: string | null;
  notes: string | null;
};

export function entriesQuery(since: string): Query {
  return q('transactions')
    .filter({ ...INDICATOR_SCOPE, date: { $gte: since } })
    .select([
      'id',
      'date',
      'amount',
      'account',
      'category',
      'payee',
      { payeeName: 'payee.name' },
      'notes',
    ])
    .orderBy([{ date: 'desc' }, 'id']);
}

/**
 * The entries without the way a Pix on credit goes through the account.
 *
 * Paid like that, one purchase prints three lines: the card lends the money,
 * the money leaves as a Pix, and the card charges it. The first two cancel
 * out, so no total changes without them — but with them a snack was bought
 * twice, and something called "Pix no crédito" gave money back.
 */
export function withoutPixOnCredit(entries: readonly Entry[]): Entry[] {
  const passedThrough = new Set<string>();
  for (const deposit of entries) {
    if (deposit.amount <= 0 || !isPixOnCreditDeposit(deposit.notes ?? '')) {
      continue;
    }
    const spent = entries.find(
      entry =>
        entry.amount === -deposit.amount &&
        entry.account === deposit.account &&
        !passedThrough.has(entry.id) &&
        Math.abs(
          monthUtils.differenceInCalendarDays(entry.date, deposit.date),
        ) <= 1,
    );
    if (spent) {
      passedThrough.add(deposit.id).add(spent.id);
    }
  }
  return entries.filter(entry => !passedThrough.has(entry.id));
}

/** `k/n` of an installment purchase, as the bank prints it at the end. */
export function readInstallment(
  notes: string | null,
): { number: number; total: number } | null {
  const match =
    /\bparcela\s+(\d{1,2})\/(\d{1,2})\b/i.exec(notes ?? '') ??
    /(\d{1,2})\/(\d{1,2})$/.exec((notes ?? '').trim());
  if (!match) {
    return null;
  }
  const number = Number(match[1]);
  const total = Number(match[2]);
  return total > 1 && number >= 1 && number <= total ? { number, total } : null;
}
