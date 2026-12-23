import type { CardDetails } from '@actual-app/core/shared/card-details';
import * as monthUtils from '@actual-app/core/shared/months';

import { sameDayNextMonth } from './payday';

export type CardPayment = { date: string; amount: number };

export type CardBill = {
  /** What the card owes now, positive, payments on their way taken off. */
  owed: number;
  /** The next day a payment is due; `null` when the bank never said. */
  dueDate: string | null;
  /** The bank only gave a past due date: this one is the month after. */
  isDueDateEstimated: boolean;
  daysLeft: number | null;
  /** What is left of a bill already closed, positive; 0 when it is settled. */
  unpaid: number;
  isOverdue: boolean;
  limit: number | null;
  /** How much of the limit is taken, from 0 to 1. */
  limitUsed: number | null;
};

/** Whether there is something to pay and a day to pay it by. */
export function hasBillDue(
  card: CardBill | null,
): card is CardBill & { dueDate: string } {
  return card !== null && card.dueDate !== null && card.owed > 0;
}

/** Payments this many days before a due date are for that bill. */
const CYCLE_DAYS = 27;
/** A bill is chased this long past its day. */
const DAYS_OVERDUE = 25;

/**
 * What to pay on a card and by when.
 *
 * The bill's total is what it came to when it closed; the payments since the
 * bill before it are what has been put against it, in one go or in several.
 */
export function readCardBill(
  details: CardDetails | null,
  balance: number,
  payments: readonly CardPayment[],
  today: string,
): CardBill {
  const owed = Math.max(0, -balance);
  const oldest = monthUtils.subDays(today, DAYS_OVERDUE);
  // The next one due first; one past its day only while it is not settled.
  const open = (details?.bills ?? [])
    .filter(bill => bill.dueDate >= oldest)
    .map(bill => {
      const from = monthUtils.subDays(bill.dueDate, CYCLE_DAYS);
      const paid = payments
        .filter(payment => payment.date > from)
        .reduce((sum, payment) => sum + payment.amount, 0);
      // Never more than the card owes: the rest was paid some other way.
      const unpaid = Math.min(owed, Math.max(0, bill.total - paid));
      return { dueDate: bill.dueDate, unpaid };
    })
    .filter(bill => bill.dueDate >= today || bill.unpaid > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const bill = open[0] ?? null;

  let dueDate = bill?.dueDate ?? details?.dueDate ?? null;
  let isDueDateEstimated = false;
  while (dueDate !== null && bill === null && dueDate < today) {
    dueDate = sameDayNextMonth(dueDate);
    isDueDateEstimated = true;
  }

  const limit = details?.limit ?? null;
  return {
    owed,
    dueDate,
    isDueDateEstimated,
    daysLeft:
      dueDate === null
        ? null
        : monthUtils.differenceInCalendarDays(dueDate, today),
    unpaid: bill?.unpaid ?? 0,
    isOverdue: bill !== null && bill.dueDate < today,
    limit,
    limitUsed: limit ? Math.min(1, owed / limit) : null,
  };
}
