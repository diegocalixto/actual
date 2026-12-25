import { isPreviewId } from '@actual-app/core/shared/transactions';
import type { TransactionEntity } from '@actual-app/core/types/models';

export type Day = {
  /** Unique in the list: it is the key of the section. */
  id: string;
  date: TransactionEntity['date'];
  transactions: TransactionEntity[];
};

/**
 * The days of a list ordered by date, each with its transactions.
 *
 * While the pages of the list are being read again one of them can be older
 * than the next, and a day that was over comes back further down. It joins the
 * section it already has: two of them would share a key.
 */
export function groupByDay(transactions: readonly TransactionEntity[]): Day[] {
  const days = new Map<string, Day>();
  let current: Day | undefined;
  for (const transaction of transactions) {
    const { date } = transaction;
    if (current?.date !== date) {
      const id = `${isPreviewId(transaction.id) ? 'preview/' : ''}${date}`;
      current = days.get(id) ?? { id, date, transactions: [] };
      days.set(id, current);
    }
    current.transactions.push(transaction);
  }
  return [...days.values()];
}
