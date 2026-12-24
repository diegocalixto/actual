import React, { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { View } from '@actual-app/components/view';
import { q } from '@actual-app/core/shared/query';
import type {
  CategoryEntity,
  CategoryGroupEntity,
} from '@actual-app/core/types/models';

import { PAGE_FOOT } from '#components/appshell/shellTheme';
import { PlanNudge } from '#components/budget/PlanNudge';
import { PullToRefresh } from '#components/mobile/PullToRefresh';
import { SchedulesProvider } from '#hooks/useCachedSchedules';
import { useLocalPref } from '#hooks/useLocalPref';
import { useSyncedPref } from '#hooks/useSyncedPref';

import { ExpenseGroupList } from './ExpenseGroupList';
import { IncomeGroup } from './IncomeGroup';
import { budgetLayout } from './v2/BudgetMobileStyle';
import { BudgetMobileSummary } from './v2/BudgetMobileSummary';
import { useBudgetMobileTotals } from './v2/useBudgetMobileTotals';

type BudgetGroupsProps = {
  categoryGroups: CategoryGroupEntity[];
  onEditCategoryGroup: (id: CategoryGroupEntity['id']) => void;
  onEditCategory: (id: CategoryEntity['id']) => void;
  month: string;
  onBudgetAction: (month: string, action: string, args: unknown) => void;
  showHiddenCategories: boolean;
};

function BudgetGroups({
  categoryGroups,
  onEditCategoryGroup,
  onEditCategory,
  month,
  onBudgetAction,
  showHiddenCategories,
}: BudgetGroupsProps) {
  const { incomeGroup, expenseGroups } = useMemo(() => {
    const categoryGroupsToDisplay = categoryGroups.filter(
      group => !group.hidden || showHiddenCategories,
    );
    return {
      incomeGroup: categoryGroupsToDisplay.find(group => group.is_income),
      expenseGroups: categoryGroupsToDisplay.filter(group => !group.is_income),
    };
  }, [categoryGroups, showHiddenCategories]);

  const [collapsedGroupIds = [], setCollapsedGroupIdsPref] =
    useLocalPref('budget.collapsed');

  const onToggleCollapse = useCallback(
    (id: CategoryGroupEntity['id']) => {
      setCollapsedGroupIdsPref(
        collapsedGroupIds.includes(id)
          ? collapsedGroupIds.filter(collapsedId => collapsedId !== id)
          : [...collapsedGroupIds, id],
      );
    },
    [collapsedGroupIds, setCollapsedGroupIdsPref],
  );

  const isCollapsed = useCallback(
    (id: CategoryGroupEntity['id']) => {
      return collapsedGroupIds.includes(id);
    },
    [collapsedGroupIds],
  );

  return (
    <View data-testid="budget-groups">
      <ExpenseGroupList
        categoryGroups={expenseGroups}
        month={month}
        onEditCategoryGroup={onEditCategoryGroup}
        onEditCategory={onEditCategory}
        onBudgetAction={onBudgetAction}
        showHiddenCategories={showHiddenCategories}
        isCollapsed={isCollapsed}
        onToggleCollapse={onToggleCollapse}
      />

      {incomeGroup && (
        <IncomeGroup
          categoryGroup={incomeGroup}
          month={month}
          showHiddenCategories={showHiddenCategories}
          onEditCategoryGroup={onEditCategoryGroup}
          onEditCategory={onEditCategory}
          onBudgetAction={onBudgetAction}
          isCollapsed={isCollapsed}
          onToggleCollapse={onToggleCollapse}
        />
      )}
    </View>
  );
}

type BudgetTableProps = {
  categoryGroups: CategoryGroupEntity[];
  month: string;
  onShowBudgetSummary: () => void;
  onBudgetAction: (month: string, action: string, args: unknown) => void;
  onRefresh: () => Promise<void>;
  onEditCategoryGroup: (id: CategoryGroupEntity['id']) => void;
  onEditCategory: (id: CategoryEntity['id']) => void;
  /** The page's alerts, rendered at the top of the same scroll area. */
  banners: ReactNode;
};

/**
 * The Budget, on a phone: the month's figure, what the plan needs a decision
 * about, then the envelopes, with income closing the page. All of it scrolls,
 * so pulling down to refresh starts at the top. No figure is computed here:
 * each part reads the budget engine's own cells.
 */
export function BudgetTable({
  categoryGroups,
  month,
  onShowBudgetSummary,
  onBudgetAction,
  onRefresh,
  onEditCategoryGroup,
  onEditCategory,
  banners,
}: BudgetTableProps) {
  const [showHiddenCategories = false] = useLocalPref(
    'budget.showHiddenCategories',
  );

  const [budgetTypePref = 'envelope'] = useSyncedPref('budgetType');
  const budgetType = budgetTypePref === 'tracking' ? 'tracking' : 'envelope';

  const { planned } = useBudgetMobileTotals(month, budgetType);
  const hasPlan = planned !== 0;
  // A month nobody planned would be a list of zeros: it is there on request.
  const [monthByHand, setMonthByHand] = useState<string | null>(null);
  const isListed = hasPlan || monthByHand === month;

  const schedulesQuery = useMemo(() => q('schedules').select('*'), []);

  return (
    <PullToRefresh onRefresh={onRefresh}>
      <View data-testid="budget-table" style={{ paddingBottom: PAGE_FOOT }}>
        <BudgetMobileSummary
          month={month}
          budgetType={budgetType}
          onShowBudgetSummary={onShowBudgetSummary}
        />
        <View style={{ padding: `18px ${budgetLayout.gutter}px 14px` }}>
          {/* Without a plan there is nothing to be over: one card says so
              instead of three alarms. */}
          {hasPlan ? (
            banners
          ) : (
            <PlanNudge
              month={month}
              onUseAverage={() => onBudgetAction(month, 'set-3-avg', undefined)}
              onPlanByHand={isListed ? undefined : () => setMonthByHand(month)}
            />
          )}

          {isListed && (
            <SchedulesProvider query={schedulesQuery}>
              <BudgetGroups
                categoryGroups={categoryGroups}
                showHiddenCategories={showHiddenCategories}
                month={month}
                onEditCategoryGroup={onEditCategoryGroup}
                onEditCategory={onEditCategory}
                onBudgetAction={onBudgetAction}
              />
            </SchedulesProvider>
          )}
        </View>
      </View>
    </PullToRefresh>
  );
}
