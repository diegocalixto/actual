import { getNormalisedString } from '@actual-app/core/shared/normalisation';
import { q } from '@actual-app/core/shared/query';
import type { RuleEntity } from '@actual-app/core/types/models';

import { useAccounts } from '#hooks/useAccounts';
import { useCategories } from '#hooks/useCategories';
import { usePayees } from '#hooks/usePayees';
import { useSchedules } from '#hooks/useSchedules';
import { readRule } from '#util/readRule';
import type { RuleReading } from '#util/readRule';

export type ReadRule = { rule: RuleEntity; reading: RuleReading };

const SCHEDULES = q('schedules').select('*');

/**
 * The rules a search finds, each read in few words: what is searched is what
 * is on the line. A rule of a schedule that is over no longer does anything,
 * and is left out.
 */
export function useRuleReadings(
  rules: readonly RuleEntity[],
  search: string,
): ReadRule[] {
  const { data: payees = [] } = usePayees();
  const { data: categories } = useCategories();
  const { data: accounts = [] } = useAccounts();
  const { schedules = [] } = useSchedules({ query: SCHEDULES });
  const names = {
    payees,
    categories: categories?.list ?? [],
    accounts,
    // A schedule without a name goes by who is paid.
    schedules: schedules.map(({ id, name, _payee }) => ({
      id,
      name: name || payees.find(payee => payee.id === _payee)?.name,
    })),
  };
  const over = new Set(
    schedules.filter(({ completed }) => completed).map(({ rule }) => rule),
  );
  const wanted = getNormalisedString(search);

  return rules
    .filter(({ id }) => !over.has(id))
    .map(rule => ({ rule, reading: readRule(rule, names) }))
    .filter(({ reading: { when, then } }) =>
      getNormalisedString(`${when} ${then}`).includes(wanted),
    );
}
