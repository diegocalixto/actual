import { getNormalisedString } from '@actual-app/core/shared/normalisation';
import { getScheduledAmount } from '@actual-app/core/shared/schedules';
import type { ScheduleEntity } from '@actual-app/core/types/models';

import { useAccounts } from '#hooks/useAccounts';
import { usePayeesById } from '#hooks/usePayees';
import { formatDay, formatPlain } from '#insights/format';

/** The schedules a search finds: by name, by who is paid, from where, how much. */
export function useScheduleFilter(
  schedules: readonly ScheduleEntity[],
  search: string,
): readonly ScheduleEntity[] {
  const { data: payees } = usePayeesById();
  const { data: accounts = [] } = useAccounts();
  const wanted = getNormalisedString(search.trim());
  if (wanted === '') {
    return schedules;
  }

  return schedules.filter(schedule =>
    [
      schedule.name,
      schedule._payee && payees?.[schedule._payee]?.name,
      accounts.find(({ id }) => id === schedule._account)?.name,
      formatPlain(Math.abs(getScheduledAmount(schedule._amount) || 0)),
      schedule.next_date && formatDay(schedule.next_date),
    ].some(text => text && getNormalisedString(text).includes(wanted)),
  );
}
