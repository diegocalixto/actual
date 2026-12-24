import { useMemo } from 'react';
import { Trans } from 'react-i18next';

import * as monthUtils from '@actual-app/core/shared/months';
import type { CategoryGroupEntity } from '@actual-app/core/types/models';

import { useSheetCell } from '#hooks/useSheetCell';
import { useSheetValue } from '#hooks/useSheetValue';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { envelopeBudget, trackingBudget } from '#spreadsheet/bindings';

import { IncomeCategoryList } from './IncomeCategoryList';
import { BudgetMobileGroupCard } from './v2/BudgetMobileGroupCard';
import { BudgetMobileGroupHeader } from './v2/BudgetMobileGroupHeader';

type IncomeGroupProps = {
  categoryGroup: CategoryGroupEntity;
  month: string;
  showHiddenCategories: boolean;
  onEditCategoryGroup: (id: CategoryGroupEntity['id']) => void;
  onEditCategory: (id: string) => void;
  onBudgetAction: (month: string, action: string, args: unknown) => void;
  isCollapsed: (id: CategoryGroupEntity['id']) => boolean;
  onToggleCollapse: (id: CategoryGroupEntity['id']) => void;
};

/**
 * Where the month's money came from. It closes the page: money already
 * received is what the plan is read against, not the subject.
 */
export function IncomeGroup({
  categoryGroup,
  month,
  showHiddenCategories,
  onEditCategoryGroup,
  onEditCategory,
  onBudgetAction,
  isCollapsed,
  onToggleCollapse,
}: IncomeGroupProps) {
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  const isTracking = budgetType === 'tracking';

  const categories = useMemo(
    () =>
      isCollapsed(categoryGroup.id)
        ? []
        : (categoryGroup.categories?.filter(
            category => !category.hidden || showHiddenCategories,
          ) ?? []),
    [
      categoryGroup.categories,
      categoryGroup.id,
      isCollapsed,
      showHiddenCategories,
    ],
  );

  const received = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'group-sum-amount'
  >(
    isTracking
      ? trackingBudget.groupSumAmount(categoryGroup.id)
      : envelopeBudget.groupSumAmount(categoryGroup.id),
  );

  // An envelope budget creates no `group-budget` cell for the income group, so
  // the read has to be skippable rather than merely ignored. `useSheetCell`
  // is the app's existing "read one cell from a named sheet, or none" hook —
  // the mobile Home already reads its month totals through it — and passing
  // `null` here means no subscription is opened at all under an envelope
  // budget, instead of binding a cell that does not exist.
  const budgeted = useSheetCell(
    monthUtils.sheetForMonth(month),
    isTracking ? trackingBudget.groupBudgeted(categoryGroup.id) : null,
  );

  return (
    <BudgetMobileGroupCard>
      <BudgetMobileGroupHeader
        name={categoryGroup.name}
        primary={
          budgeted
            ? { value: budgeted, caption: <Trans>Planejado</Trans> }
            : { value: received }
        }
        secondary={
          budgeted
            ? { value: received, caption: <Trans>Recebido</Trans> }
            : undefined
        }
        isCollapsed={isCollapsed(categoryGroup.id)}
        onToggleCollapse={() => onToggleCollapse(categoryGroup.id)}
        onEditGroup={() => onEditCategoryGroup(categoryGroup.id)}
        isHidden={!!categoryGroup.hidden}
        hasDragHandle={false}
      />

      <IncomeCategoryList
        categories={categories}
        month={month}
        onEditCategory={onEditCategory}
        onBudgetAction={onBudgetAction}
      />
    </BudgetMobileGroupCard>
  );
}
