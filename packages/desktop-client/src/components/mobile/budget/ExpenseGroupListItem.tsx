import { useCallback, useMemo } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { GridListItem } from 'react-aria-components';
import { Trans } from 'react-i18next';

import type {
  CategoryEntity,
  CategoryGroupEntity,
} from '@actual-app/core/types/models';

import { useSheetValue } from '#hooks/useSheetValue';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { envelopeBudget, trackingBudget } from '#spreadsheet/bindings';

import { ExpenseCategoryList } from './ExpenseCategoryList';
import { BudgetMobileGroupCard } from './v2/BudgetMobileGroupCard';
import { BudgetMobileGroupHeader } from './v2/BudgetMobileGroupHeader';
import { asMagnitude } from './v2/budgetMobileMoney';

type ExpenseGroupListItemProps = ComponentPropsWithoutRef<
  typeof GridListItem<CategoryGroupEntity>
> & {
  month: string;
  showHiddenCategories: boolean;
  onEditCategoryGroup: (id: CategoryGroupEntity['id']) => void;
  onEditCategory: (id: string) => void;
  onBudgetAction: (month: string, action: string, args: unknown) => void;
  isCollapsed: (id: CategoryGroupEntity['id']) => boolean;
  onToggleCollapse: (id: CategoryGroupEntity['id']) => void;
  isHidden: boolean;
};

export function ExpenseGroupListItem({
  onEditCategoryGroup,
  onEditCategory,
  month,
  onBudgetAction,
  showHiddenCategories,
  isCollapsed,
  onToggleCollapse,
  isHidden,
  ...props
}: ExpenseGroupListItemProps) {
  const { value: categoryGroup } = props;

  const categories = useMemo(
    () =>
      !categoryGroup || isCollapsed(categoryGroup.id)
        ? []
        : (categoryGroup.categories?.filter(
            category => !category.hidden || showHiddenCategories,
          ) ?? []),
    [categoryGroup, isCollapsed, showHiddenCategories],
  );

  const shouldHideCategory = useCallback(
    (category: CategoryEntity) => {
      return !!(category.hidden || categoryGroup?.hidden);
    },
    [categoryGroup?.hidden],
  );

  if (!categoryGroup) {
    return null;
  }

  return (
    <GridListItem textValue={categoryGroup.name} {...props}>
      <BudgetMobileGroupCard>
        <ExpenseGroupHeader
          categoryGroup={categoryGroup}
          onEditCategoryGroup={onEditCategoryGroup}
          isCollapsed={isCollapsed}
          onToggleCollapse={onToggleCollapse}
          isHidden={isHidden}
        />

        <ExpenseCategoryList
          categoryGroup={categoryGroup}
          categories={categories}
          month={month}
          onEditCategory={onEditCategory}
          onBudgetAction={onBudgetAction}
          shouldHideCategory={shouldHideCategory}
        />
      </BudgetMobileGroupCard>
    </GridListItem>
  );
}

type ExpenseGroupHeaderProps = {
  categoryGroup: CategoryGroupEntity;
  onEditCategoryGroup: (id: CategoryGroupEntity['id']) => void;
  isCollapsed: (id: CategoryGroupEntity['id']) => boolean;
  onToggleCollapse: (id: CategoryGroupEntity['id']) => void;
  isHidden: boolean;
};

/**
 * A group's own line. Its figures are the engine's cells for the group and
 * never a sum of the rows, so a folded group still tells the truth.
 */
export function ExpenseGroupHeader({
  categoryGroup,
  onEditCategoryGroup,
  isCollapsed,
  onToggleCollapse,
  isHidden,
}: ExpenseGroupHeaderProps) {
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  const isTracking = budgetType === 'tracking';

  const budgeted = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'group-budget'
  >(
    isTracking
      ? trackingBudget.groupBudgeted(categoryGroup.id)
      : envelopeBudget.groupBudgeted(categoryGroup.id),
  );

  const balance = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'group-leftover'
  >(
    isTracking
      ? trackingBudget.groupBalance(categoryGroup.id)
      : envelopeBudget.groupBalance(categoryGroup.id),
  );

  const spent = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'group-sum-amount'
  >(
    isTracking
      ? trackingBudget.groupSumAmount(categoryGroup.id)
      : envelopeBudget.groupSumAmount(categoryGroup.id),
  );
  // As in its rows: without a limit there is only what was spent.
  const hasNoLimit = isTracking && budgeted === 0;

  return (
    <BudgetMobileGroupHeader
      name={categoryGroup.name}
      primary={
        hasNoLimit
          ? { value: spent === null ? null : asMagnitude(spent) }
          : { value: budgeted, caption: <Trans>Planejado</Trans> }
      }
      secondary={
        hasNoLimit
          ? undefined
          : { value: balance, caption: <Trans>Saldo</Trans> }
      }
      isCollapsed={isCollapsed(categoryGroup.id)}
      onToggleCollapse={() => onToggleCollapse(categoryGroup.id)}
      onEditGroup={() => onEditCategoryGroup(categoryGroup.id)}
      isHidden={isHidden}
      hasDragHandle
    />
  );
}
