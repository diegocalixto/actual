import { LATE_FEES } from '@actual-app/core/shared/autopilot/merchants';
import * as monthUtils from '@actual-app/core/shared/months';

import type { Entry } from './entries';
import type { RecurringCharge } from './recurring';

/**
 * Something that just happened and that no one would go looking for: a service
 * charged twice, interest on a late bill, a price that went up, a
 * subscription that started.
 *
 * It is news and not a task, so it is told for some days and then lets go by
 * itself: a line that waits to be dismissed is one more thing to look after.
 */
export type Notice = {
  /** Stable while it is told. */
  id: string;
  kind: 'doubled' | 'lateFees' | 'raised' | 'started';
  /** Who charges it; `null` for the fees, which the kind already names. */
  name: string | null;
  /** Positive. */
  amount: number;
  category: string | null;
};

const DAYS_TOLD = 10;
/** The top of the screen is for the money, not for the news. */
const MOST = 2;
/** Cents of interest are not worth a line. */
const SMALLEST_FEE = 500;

export function recentNotices(
  charges: readonly RecurringCharge[],
  entries: readonly Entry[],
  today: string,
): Notice[] {
  const isRecent = (date: string) => {
    const days = monthUtils.differenceInCalendarDays(today, date);
    return days >= 0 && days <= DAYS_TOLD;
  };
  const tell = (kind: Notice['kind'], charge: RecurringCharge): Notice => ({
    id: `${kind}-${charge.id}`,
    kind,
    name: charge.name,
    amount: charge.amount,
    category: charge.category,
  });

  const current = charges.filter(
    ({ status, lastDate }) => status !== 'stopped' && isRecent(lastDate),
  );
  const doubled = current.filter(
    ({ isDoubled, payee }, index) =>
      isDoubled &&
      current.findIndex(other => other.isDoubled && other.payee === payee) ===
        index,
  );
  const told = new Set(doubled.map(({ payee }) => payee));
  const others = current.filter(({ payee }) => !told.has(payee));

  const fees = entries.filter(
    ({ payeeName, date }) => payeeName === LATE_FEES && isRecent(date),
  );
  const paid = -fees.reduce((sum, { amount }) => sum + amount, 0);

  return [
    ...doubled.map(charge => tell('doubled', charge)),
    ...(paid >= SMALLEST_FEE
      ? [
          {
            id: 'lateFees',
            kind: 'lateFees' as const,
            name: null,
            amount: paid,
            category: fees[0].category,
          },
        ]
      : []),
    ...others
      .filter(
        ({ amount, previousAmount }) =>
          previousAmount !== null && amount > previousAmount,
      )
      .map(charge => tell('raised', charge)),
    ...others
      .filter(({ status }) => status === 'new')
      .map(charge => tell('started', charge)),
  ].slice(0, MOST);
}
