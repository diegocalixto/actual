import { useCallback, useEffect, useMemo, useState } from 'react';

import * as monthUtils from '@actual-app/core/shared/months';
import { groupById } from '@actual-app/core/shared/util';
import type { CategoryEntity } from '@actual-app/core/types/models';
import { ptBR } from 'date-fns/locale';

import { useBudgetActions } from '#budget/mutations';
import type { LabEnvelope } from '#components/v2lab/budget/BudgetView';
import { iconForCategory } from '#components/v2lab/LabStyle';
import { useCategories } from '#hooks/useCategories';
import { useLocalPref } from '#hooks/useLocalPref';
import { useSpreadsheet } from '#hooks/useSpreadsheet';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { envelopeBudget, trackingBudget } from '#spreadsheet/bindings';

import { hueForId } from './budgetPresentation';

/**
 * Everything the real Budget shows, read from the application's own sources.
 *
 * Dates are formatted in pt-BR rather than through `useLocale()`: this screen's
 * own copy is Portuguese, so a month rendered as "August" would be the page
 * disagreeing with itself.
 *
 * No figure is recomputed here: each one is a spreadsheet cell the Budget
 * engine already maintains — `catBudgeted`, `catSumAmount`, `totalIncome` — so
 * this page and the classic table can never disagree. The adapter's job is
 * shape, turning categories and cells into the props the approved components
 * take, plus the writes the screen is allowed to make: moving month, filling a
 * month from the average and editing a budgeted amount, all through the app's
 * own mutation.
 */
export function useRealBudgetData() {
  const applyBudgetAction = useBudgetActions();

  // The same preference the classic Budget page uses, so moving month here
  // moves it there too.
  const [startMonthPref, setStartMonthPref] = useLocalPref('budget.startMonth');
  const month = startMonthPref || monthUtils.currentMonth();
  const sheetName = monthUtils.sheetForMonth(month);

  const [budgetTypePref] = useSyncedPref('budgetType');
  const isTracking = budgetTypePref === 'tracking';
  const bindings = isTracking ? trackingBudget : envelopeBudget;

  // --- month totals ---------------------------------------------------------
  const income = useCell(sheetName, bindings.totalIncome);

  // What is still free to assign, taken from the cell the classic Budget's own
  // "To Budget" reads. Never derived here: the engine's `to-budget` is
  // `available-funds + last-month-overspent + total-budgeted - buffered`, where
  // `available-funds` already folds in the balance carried from the previous
  // month. A local `income - budgeted` sees none of that and drifts the moment
  // a month closes with anything left over or overspent.
  //
  // Tracking budgets maintain no such cell, so the figure is `null` there and
  // the band omits the metric rather than inventing one.
  const toDistribute = useCell(
    sheetName,
    isTracking ? null : envelopeBudget.toBudget,
  );

  // The month's whole plan and whole spend, as the engine totals them. Summing
  // the visible rows would leave out a hidden category that still holds budget
  // and still spends, and the band speaks for the month, not for the list.
  //
  // Signs differ by budget type and are normalised here, once: the envelope
  // engine stores `total-budgeted` negated, the tracking engine does not, and
  // `total-spent` is negative in both because it sums transactions.
  const totalBudgetedCell = useCell(
    sheetName,
    isTracking
      ? trackingBudget.totalBudgetedExpense
      : envelopeBudget.totalBudgeted,
  );
  const totalSpentCell = useCell(sheetName, bindings.totalSpent);

  const totalBudgeted =
    totalBudgetedCell === null
      ? null
      : isTracking
        ? totalBudgetedCell
        : -totalBudgetedCell;
  const totalSpent = totalSpentCell === null ? null : -totalSpentCell;

  // --- envelopes ------------------------------------------------------------
  const {
    data: { list: categories, grouped: categoryGroups } = {
      list: [],
      grouped: [],
    },
    isPlaceholderData: areCategoriesPending,
  } = useCategories();

  const groupsById = useMemo(() => groupById(categoryGroups), [categoryGroups]);

  const expenseCategories = useMemo(
    () =>
      categories.filter(
        category =>
          !category.is_income &&
          !category.hidden &&
          !groupsById[category.group]?.hidden,
      ),
    [categories, groupsById],
  );

  const budgetedByCategory = useCategoryCells(
    sheetName,
    expenseCategories,
    bindings.catBudgeted,
  );
  const spentByCategory = useCategoryCells(
    sheetName,
    expenseCategories,
    bindings.catSumAmount,
  );
  // The same cell the classic Budget's "Balance" column reads. Not
  // `budgeted - spent`: the engine folds in whatever the envelope carried over
  // from last month, which a local subtraction cannot see.
  const balanceByCategory = useCategoryCells(
    sheetName,
    expenseCategories,
    bindings.catBalance,
  );

  const envelopes: LabEnvelope[] = useMemo(
    () =>
      expenseCategories.map(category => ({
        id: category.id,
        name: category.name,
        // Chosen from the name, and only as presentation: the model carries no
        // icon, and an unrecognised name falls back to a plain tag.
        Icon: iconForCategory(category.name),
        hue: hueForId(category.id),
        budgeted: budgetedByCategory[category.id] ?? 0,
        // Cells report spending as negative; the approved row reads it as an
        // amount consumed, so the sign is flipped once, here.
        spent: -(spentByCategory[category.id] ?? 0),
        available: balanceByCategory[category.id] ?? 0,
        // In a tracking budget a zero is no limit set. An envelope with zero
        // in it is an empty envelope, and spending from it is overspending.
        hasNoLimit: isTracking && !budgetedByCategory[category.id],
      })),
    [
      expenseCategories,
      budgetedByCategory,
      spentByCategory,
      balanceByCategory,
      isTracking,
    ],
  );

  const isEnvelopesLoading =
    areCategoriesPending ||
    expenseCategories.some(category => !(category.id in budgetedByCategory));

  // --- the writes this screen may make ---------------------------------
  const onPreviousMonth = useCallback(
    () => setStartMonthPref(monthUtils.subMonths(month, 1)),
    [month, setStartMonthPref],
  );
  const onNextMonth = useCallback(
    () => setStartMonthPref(monthUtils.addMonths(month, 1)),
    [month, setStartMonthPref],
  );

  /**
   * The bridge to the application's own budget actions.
   *
   * A passthrough, and nothing more: transferring money between categories,
   * covering overspending and flipping carryover are the engine's rules, and
   * this screen only asks for them. No amount is computed here, and no decision
   * is made about where money may come from.
   *
   * The one assertion is the seam between two type styles: `BalanceMovementMenu`
   * is the classic Budget's own component and hands its payload as `unknown`,
   * while the mutation takes a discriminated union. The menu is the only caller,
   * and the payloads it raises are the engine's own shapes — the same ones the
   * classic Budget page forwards unchecked.
   */
  const onBudgetAction = useCallback(
    (actionMonth: string, type: string, args: unknown) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the classic menu types its payload as `unknown`
      applyBudgetAction.mutate({
        month: actionMonth,
        type,
        args,
      } as Parameters<typeof applyBudgetAction.mutate>[0]);
    },
    [applyBudgetAction],
  );

  const onUseAverage = useCallback(
    () => applyBudgetAction.mutate({ month, type: 'set-3-avg' }),
    [applyBudgetAction, month],
  );

  const onBudgetedChange = useCallback(
    (categoryId: string, amount: number) => {
      applyBudgetAction.mutate({
        month,
        type: 'budget-amount',
        args: { category: categoryId, amount },
      });
    },
    [applyBudgetAction, month],
  );

  return {
    income,
    toDistribute,
    totalBudgeted,
    totalSpent,
    month,
    sheetName,
    // Which engine the cells above came from, so the page can word its notes
    // for the right one rather than inferring it from a cell that is also
    // `null` while loading.
    budgetType: isTracking ? ('tracking' as const) : ('envelope' as const),
    onBudgetAction,
    envelopes,
    monthLabel: capitalise(monthUtils.format(month, "MMMM 'de' yyyy", ptBR)),
    isEnvelopesLoading,
    onPreviousMonth,
    onNextMonth,
    onUseAverage,
    onBudgetedChange,
  };
}

/** One cell, read-only. A `null` name means this budget type has no such cell. */
function useCell(sheetName: string, cellName: string | null): number | null {
  const spreadsheet = useSpreadsheet();
  const [value, setValue] = useState<number | null>(null);

  useEffect(() => {
    setValue(null);

    if (cellName === null) {
      return;
    }

    return spreadsheet.bind(sheetName, cellName, result => {
      setValue(typeof result.value === 'number' ? result.value : null);
    });
  }, [spreadsheet, sheetName, cellName]);

  return value;
}

/**
 * One binding per category, the same subscription shape the Home dashboard
 * uses. Read-only: opening this page never changes the budget.
 */
function useCategoryCells(
  sheetName: string,
  categories: CategoryEntity[],
  field: (id: string) => string,
): Record<CategoryEntity['id'], number> {
  const spreadsheet = useSpreadsheet();
  const [values, setValues] = useState<Record<string, number>>({});

  const bindings = useMemo(
    () =>
      categories.map(category => [category.id, field(category.id)] as const),
    [categories, field],
  );

  useEffect(() => {
    setValues({});
  }, [sheetName]);

  useEffect(() => {
    const unbinds = bindings.map(([id, binding]) =>
      spreadsheet.bind(sheetName, binding, result => {
        const value = typeof result.value === 'number' ? result.value : 0;
        setValues(previous =>
          previous[id] === value ? previous : { ...previous, [id]: value },
        );
      }),
    );

    return () => unbinds.forEach(unbind => unbind());
  }, [bindings, sheetName, spreadsheet]);

  return values;
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
