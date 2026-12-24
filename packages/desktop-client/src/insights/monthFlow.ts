import { totalsByKey } from '@actual-app/core/shared/month-indicators';
import type { IndicatorCategories } from '@actual-app/core/shared/month-indicators';
import * as monthUtils from '@actual-app/core/shared/months';

import type { Entry } from './entries';

export type FlowDay = {
  day: string;
  /** What came in since the first of the month. */
  income: number;
  /** What was spent since then, refunds taken off. */
  spending: number;
  /** `income - spending`. */
  result: number;
};

/**
 * A month as it unfolds: each day holds the total so far, so the last one is
 * the month's own. The month under way ends today, since a line drawn over
 * days that have not come would say that nothing happens in them.
 */
export function monthFlow(
  entries: readonly Entry[],
  month: string,
  today: string,
  categories: IndicatorCategories,
): FlowDay[] {
  const last = monthUtils.lastDayOfMonth(month);
  const byDay = totalsByKey(
    entries
      .filter(({ date }) => date.slice(0, 7) === month)
      .map(({ date, category, amount }) => ({ key: date, category, amount })),
    categories,
  );

  let income = 0;
  let spending = 0;
  return monthUtils
    .dayRangeInclusive(
      monthUtils.firstDayOfMonth(month),
      today < last ? today : last,
    )
    .map(day => {
      const totals = byDay.get(day);
      income += totals?.classifiedIncome ?? 0;
      spending += totals?.spending ?? 0;
      return { day, income, spending, result: income - spending };
    });
}
