import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { TextOneLine } from '@actual-app/components/text-one-line';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';
import type { CategoryEntity } from '@actual-app/core/types/models';
import { css } from '@emotion/css';

import { FinancialText } from '#components/FinancialText';
import { useSheetCell } from '#hooks/useSheetCell';
import { useSheetValue } from '#hooks/useSheetValue';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { envelopeBudget, trackingBudget } from '#spreadsheet/bindings';

import { BudgetMobileAmount } from './BudgetMobileAmount';
import { ActivityButton } from './BudgetMobileCategoryRow';
import { usedPercent } from './budgetMobileMoney';
import { BudgetMobileProgress } from './BudgetMobileProgress';
import { BudgetMobileTile } from './BudgetMobileTile';
import { useCategoryBudgetMenu } from './useCategoryBudgetMenu';

/** What a control answers a press with. Touch has no hover to do it. */
const PRESSED = 'rgba(150, 180, 215, 0.1)';

type BudgetMobileIncomeRowProps = {
  category: CategoryEntity;
  month: string;
  isHidden: boolean;
  onEditCategory: (id: CategoryEntity['id']) => void;
  onBudgetAction: (month: string, action: string, args: unknown) => void;
  /**
   * What the amount opens: under an envelope budget the income's balance menu,
   * where its carryover lives; under a tracking one, its transactions.
   */
  onPressAmount: () => void;
  onShowActivity: () => void;
};

/**
 * One source of income. Only a tracking budget plans its income, so only there
 * does the row have a bar, and the control that edits what is expected.
 */
export function BudgetMobileIncomeRow({
  category,
  month,
  isHidden,
  onEditCategory,
  onBudgetAction,
  onPressAmount,
  onShowActivity,
}: BudgetMobileIncomeRowProps) {
  const { t } = useTranslation();
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  const isTracking = budgetType === 'tracking';

  const received = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'sum-amount'
  >(
    isTracking
      ? trackingBudget.catSumAmount(category.id)
      : envelopeBudget.catSumAmount(category.id),
  );
  // An envelope budget has no such cell for income, and `null` asks for none.
  const budgeted = useSheetCell(
    monthUtils.sheetForMonth(month),
    isTracking ? trackingBudget.catBudgeted(category.id) : null,
  );

  const onOpenBudgetMenu = useCategoryBudgetMenu({
    category,
    month,
    onBudgetAction,
  });

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 66,
        padding: '0 4px',
        opacity: isHidden ? 0.5 : undefined,
      }}
    >
      <Button
        slot="drag"
        // The handle react-aria's drag hooks look for.
        style={{
          opacity: 0,
          width: 1,
          height: 1,
          position: 'absolute',
          overflow: 'hidden',
        }}
      />

      <BudgetMobileTile category={category} />

      <View style={{ flex: 1, minWidth: 0 }}>
        <Button
          variant="bare"
          onPress={() => onEditCategory(category.id)}
          aria-label={t('Abrir menu da categoria {{name}}', {
            name: category.name,
          })}
          className={css({
            width: '100%',
            minHeight: isTracking ? 46 : 66,
            justifyContent: 'flex-start',
            alignItems: isTracking ? 'flex-end' : 'center',
            padding: isTracking ? '0 2px 5px' : '0 2px',
            borderRadius: 6,
            '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
            '&[data-pressed]': { backgroundColor: PRESSED },
          })}
        >
          <TextOneLine
            data-testid="category-name"
            style={{
              fontSize: 16,
              fontWeight: 600,
              textAlign: 'left',
              color: 'var(--dfl-text)',
            }}
          >
            {category.name}
          </TextOneLine>
        </Button>

        {isTracking && (
          <Button
            variant="bare"
            onPress={onOpenBudgetMenu}
            aria-label={t('Editar o orçamento de {{name}}', {
              name: category.name,
            })}
            className={css({
              width: '100%',
              minHeight: 46,
              alignItems: 'flex-start',
              padding: '5px 2px 0',
              borderRadius: 6,
              '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
              '&[data-pressed]': { backgroundColor: PRESSED },
            })}
          >
            <View
              style={{
                width: '100%',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <View style={{ flex: 1, minWidth: 40 }}>
                <BudgetMobileProgress
                  percent={usedPercent(received, budgeted ?? null)}
                  tone="var(--dfl-positive)"
                />
              </View>
              {Boolean(budgeted) && (
                <FinancialText
                  style={{
                    flexShrink: 0,
                    fontSize: 13,
                    fontWeight: 550,
                    color: 'var(--dfl-text-2)',
                  }}
                >
                  <BudgetMobileAmount value={budgeted ?? null} ownsControl />
                </FinancialText>
              )}
            </View>
          </Button>
        )}
      </View>

      <Button
        variant="bare"
        onPress={onPressAmount}
        aria-label={
          isTracking
            ? t('Ver as transações de {{name}}', { name: category.name })
            : t('Abrir menu de saldo de {{name}}', { name: category.name })
        }
        className={css({
          flexShrink: 0,
          minWidth: 46,
          minHeight: 66,
          padding: '0 4px',
          borderRadius: 8,
          '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
          '&[data-pressed]': { backgroundColor: PRESSED },
        })}
      >
        <FinancialText
          style={{
            fontSize: 15.5,
            fontWeight: 650,
            whiteSpace: 'nowrap',
            color: 'var(--dfl-positive)',
          }}
        >
          <BudgetMobileAmount value={received} ownsControl />
        </FinancialText>
      </Button>

      <ActivityButton name={category.name} onPress={onShowActivity} />
    </View>
  );
}
