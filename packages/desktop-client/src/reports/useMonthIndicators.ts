import { useMemo } from 'react';

import type {
  IndicatorCategories,
  IndicatorQueryRow,
  IndicatorTotals,
  SpendingComposition,
} from '@actual-app/core/shared/month-indicators';
import {
  computeTotals,
  indicatorCategories,
  indicatorNotesQuery,
  monthIndicatorRowsQuery,
  notesLookup,
  spendingComposition,
  toIndicatorRows,
  totalsByKey,
} from '@actual-app/core/shared/month-indicators';

import { useCategories } from '#hooks/useCategories';
import { useQuery } from '#hooks/useQuery';

/**
 * The screens' side of `@actual-app/core/shared/month-indicators`: it runs that
 * module's queries and hands their rows to that module's arithmetic. The rules
 * themselves live there, with the file as the only source of what counts — the
 * notes that mark extraordinary inflows included.
 */

type NoteRow = { id: string; note: string | null };

export function useIndicatorCategories(): {
  categories: IndicatorCategories;
  isLoading: boolean;
} {
  const { data: views, isPlaceholderData } = useCategories();
  const list = useMemo(() => views?.list ?? [], [views]);
  const grouped = useMemo(() => views?.grouped ?? [], [views]);

  // The marks are notes, so a note edited anywhere reclassifies the month on
  // its own: this is a live query like the rows'.
  const { data: notes, isLoading: loadingNotes } = useQuery<NoteRow>(
    () => indicatorNotesQuery(),
    [],
  );

  const categories = useMemo(
    () => indicatorCategories(list, grouped, notesLookup(notes)),
    [list, grouped, notes],
  );

  return { categories, isLoading: isPlaceholderData || loadingNotes };
}

export type MonthIndicators = {
  /** The month under the shared rules; `null` until every query has answered. */
  totals: IndicatorTotals | null;
  /** The same totals per day, for a running curve. */
  byDay: Map<string, IndicatorTotals>;
  /** Where the spending went and what came back, "Sem categoria" included. */
  composition: SpendingComposition;
  categories: IndicatorCategories;
  isLoading: boolean;
};

/**
 * One month of the budget's accounts, added up under the shared rules. The
 * Home's summary, the Home's spending list and the Reports' tiles, curve and
 * categories all read this, so they print one month.
 *
 * Nothing is derived until every query has answered. Outflows and inflows
 * arrive separately, and a composition built on half of them would show gross
 * spending with none of its refunds netted — a wrong figure, not a partial one.
 *
 * `lastDay` reads the month only that far: a month under way can only be set
 * against the same stretch of another.
 */
export function useMonthIndicators(
  month: string,
  lastDay?: string,
): MonthIndicators {
  const { data: outflows, isLoading: loadingOutflows } =
    useQuery<IndicatorQueryRow>(
      () => monthIndicatorRowsQuery(month, 'outflow'),
      [month],
    );
  const { data: inflows, isLoading: loadingInflows } =
    useQuery<IndicatorQueryRow>(
      () => monthIndicatorRowsQuery(month, 'inflow'),
      [month],
    );
  const { categories, isLoading: loadingCategories } = useIndicatorCategories();

  const isLoading = loadingOutflows || loadingInflows || loadingCategories;

  return useMemo(() => {
    const all = isLoading ? [] : toIndicatorRows(outflows, inflows);
    const rows = lastDay ? all.filter(row => row.key <= lastDay) : all;

    return {
      totals: isLoading ? null : computeTotals(rows, categories),
      byDay: totalsByKey(rows, categories),
      composition: spendingComposition(rows, categories),
      categories,
      isLoading,
    };
  }, [outflows, inflows, categories, isLoading, lastDay]);
}
