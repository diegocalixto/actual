import { useResponsive } from '@actual-app/components/hooks/useResponsive';

import type { Entry } from '#insights/entries';
import { formatDay } from '#insights/format';

import { useNavigate } from './useNavigate';

/**
 * Opens one entry to be read or corrected: its own page on a phone; on the
 * desktop, where entries are edited in the register, its account narrowed to
 * that place on that day.
 */
export function useOpenEntry(): (entry: Entry) => void {
  const navigate = useNavigate();
  const { isNarrowWidth } = useResponsive();
  return entry => {
    if (isNarrowWidth) {
      void navigate(`/transactions/${entry.id}`);
      return;
    }
    void navigate(`/accounts/${entry.account}`, {
      state: {
        goBack: true,
        filterName: [entry.payeeName, formatDay(entry.date)]
          .filter(Boolean)
          .join(' · '),
        filterConditions: [
          { field: 'date', op: 'is', value: entry.date, type: 'date' },
          ...(entry.payee
            ? [{ field: 'payee', op: 'is', value: entry.payee, type: 'id' }]
            : []),
        ],
      },
    });
  };
}
