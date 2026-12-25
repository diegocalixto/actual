import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgArrowThickRight } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { TextOneLine } from '@actual-app/components/text-one-line';
import { View } from '@actual-app/components/view';
import type { CategoryEntity } from '@actual-app/core/types/models';
import { css } from '@emotion/css';

import { FinancialText } from '#components/FinancialText';
import { LineIcon } from '#components/kit/LineIcon';
import { useCategoryScheduleGoalTemplateIndicator } from '#hooks/useCategoryScheduleGoalTemplateIndicator';
import { useLocalPref } from '#hooks/useLocalPref';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { useSheetValue } from '#hooks/useSheetValue';
import { useSyncedPref } from '#hooks/useSyncedPref';
import { envelopeBudget, trackingBudget } from '#spreadsheet/bindings';

import { BudgetMobileAmount } from './BudgetMobileAmount';
import { asMagnitude, formatCurrency, usedPercent } from './budgetMobileMoney';
import { BudgetMobileProgress } from './BudgetMobileProgress';
import { BudgetMobileTile } from './BudgetMobileTile';
import { toneFor } from './budgetMobileTone';
import { useCategoryBalanceMenu } from './useCategoryBalanceMenu';
import { useCategoryBudgetMenu } from './useCategoryBudgetMenu';

/**
 * A finger's 44pt and a point to spare: rows start on fractional offsets, and
 * an exact 44 lost its last half point to the neighbour when rounded.
 */
const TARGET = 46;
/** What a control answers a press with. Touch has no hover to do it. */
const PRESSED = 'rgba(150, 180, 215, 0.1)';

type BudgetMobileCategoryRowProps = {
  category: CategoryEntity;
  month: string;
  isHidden: boolean;
  onEditCategory: (id: CategoryEntity['id']) => void;
  onBudgetAction: (month: string, action: string, args: unknown) => void;
  onShowActivity: () => void;
};

/**
 * How full a category is, and what is left of it: a name, a bar and a figure.
 *
 * Four controls share the row with nothing left over: the name opens the
 * category's menu, the bar edits its plan, the figure opens the balance's
 * menu, and the arrow its transactions. A press tints the one that took it.
 * Nothing here computes a figure: they are the budget engine's own cells.
 */
export function BudgetMobileCategoryRow({
  category,
  month,
  isHidden,
  onEditCategory,
  onBudgetAction,
  onShowActivity,
}: BudgetMobileCategoryRowProps) {
  const { t } = useTranslation();
  const isPrivacyEnabled = usePrivacyMode();
  const [budgetType = 'envelope'] = useSyncedPref('budgetType');
  const isTracking = budgetType === 'tracking';
  // Which amount stands beside the share, the plan or what was spent: the
  // upstream table's choice between its two columns, made in the page's menu.
  const [showSpentColumn = false] = useLocalPref('mobile.showSpentColumn');

  const budgeted = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'budget'
  >(
    isTracking
      ? trackingBudget.catBudgeted(category.id)
      : envelopeBudget.catBudgeted(category.id),
  );
  const spent = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'sum-amount'
  >(
    isTracking
      ? trackingBudget.catSumAmount(category.id)
      : envelopeBudget.catSumAmount(category.id),
  );
  const balance = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'leftover'
  >(
    isTracking
      ? trackingBudget.catBalance(category.id)
      : envelopeBudget.catBalance(category.id),
  );
  const carryover = useSheetValue<
    'envelope-budget' | 'tracking-budget',
    'carryover'
  >(
    isTracking
      ? trackingBudget.catCarryover(category.id)
      : envelopeBudget.catCarryover(category.id),
  );

  const onOpenBudgetMenu = useCategoryBudgetMenu({
    category,
    month,
    onBudgetAction,
  });
  const onOpenBalanceMenu = useCategoryBalanceMenu({
    category,
    month,
    onBudgetAction,
  });

  const { schedule, scheduleStatus } = useCategoryScheduleGoalTemplateIndicator(
    { category, month },
  );

  const spentMagnitude = spent === null ? null : asMagnitude(spent);
  const percent = usedPercent(spentMagnitude, budgeted);
  // In a tracking budget a zero is no limit set, not a limit of nothing: such
  // a category is never over, it only spent.
  const hasNoLimit = isTracking && budgeted === 0;
  const tone = hasNoLimit ? 'var(--dfl-text)' : toneFor(balance, percent);
  // A figure of its own inside the phrase, so privacy mode can hide it and
  // leave the share readable.
  const amount = (
    <BudgetMobileAmount
      value={showSpentColumn ? spentMagnitude : budgeted}
      ownsControl
    />
  );

  // With privacy mode on the name stops short of the amounts: a label is read
  // aloud, and it is the one place a hidden figure would still be spelled out.
  const planLabel =
    isPrivacyEnabled || spentMagnitude === null || budgeted === null
      ? t('Editar o orçamento de {{name}}', { name: category.name })
      : t(
          'Editar o orçamento de {{name}}. Gasto {{spent}} de {{planned}} planejado.',
          {
            name: category.name,
            spent: formatCurrency(spentMagnitude),
            planned: formatCurrency(budgeted),
          },
        );

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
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

      <BudgetMobileTile
        category={category}
        scheduleStatus={(schedule && scheduleStatus) || undefined}
      />

      <View style={{ flex: 1, minWidth: 0 }}>
        <Button
          variant="bare"
          onPress={() => onEditCategory(category.id)}
          aria-label={t('Abrir menu da categoria {{name}}', {
            name: category.name,
          })}
          className={css({
            width: '100%',
            minHeight: TARGET,
            justifyContent: 'flex-start',
            // The name rests on the band's floor, over its bar.
            alignItems: 'flex-end',
            padding: '0 2px 5px',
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

        <Button
          variant="bare"
          onPress={onOpenBudgetMenu}
          aria-label={planLabel}
          className={css({
            width: '100%',
            minHeight: TARGET,
            // The bar hangs from the band's ceiling, under its name.
            alignItems: 'flex-start',
            padding: '5px 2px 0',
            borderRadius: 6,
            '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
            '&[data-pressed]': { backgroundColor: PRESSED },
          })}
        >
          {/* The bar and the phrase share a line while both fit; a long
              amount takes the next line whole. */}
          <View
            style={{
              width: '100%',
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'flex-end',
              columnGap: 8,
              rowGap: 3,
            }}
          >
            <View style={{ flex: '1 1 40px', minWidth: 40 }}>
              <BudgetMobileProgress percent={percent} tone={tone} />
            </View>
            {!hasNoLimit && (
              <FinancialText
                style={{
                  flex: '0 1 auto',
                  minWidth: 0,
                  maxWidth: '100%',
                  fontSize: 13,
                  fontWeight: 550,
                  textAlign: 'right',
                  color: 'var(--dfl-text-2)',
                }}
              >
                {percent === null ? (
                  amount
                ) : (
                  <Trans>
                    {{ percent }}% de {amount}
                  </Trans>
                )}
              </FinancialText>
            )}
          </View>
        </Button>
      </View>

      <Button
        variant="bare"
        onPress={onOpenBalanceMenu}
        aria-label={t('Abrir menu de saldo de {{name}}', {
          name: category.name,
        })}
        className={css({
          position: 'relative',
          flexShrink: 0,
          minWidth: TARGET,
          minHeight: 2 * TARGET,
          padding: '0 4px',
          borderRadius: 8,
          '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
          '&[data-pressed]': { backgroundColor: PRESSED },
        })}
      >
        <View style={{ alignItems: 'flex-end' }}>
          <FinancialText
            style={{
              fontSize: 15.5,
              fontWeight: 650,
              whiteSpace: 'nowrap',
              color: tone,
            }}
          >
            <BudgetMobileAmount
              value={hasNoLimit ? spentMagnitude : balance}
              ownsControl
            />
          </FinancialText>
          {!hasNoLimit && (
            <Text style={{ fontSize: 12, color: 'var(--dfmb-label)' }}>
              <Trans>Saldo</Trans>
            </Text>
          )}
        </View>
        {/* The balance rolls over into next month, which the menu behind this
            control turns on and off. */}
        {Boolean(carryover) && (
          <View
            style={{
              position: 'absolute',
              right: -2,
              top: 'calc(50% - 16px)',
              color: tone,
            }}
          >
            <SvgArrowThickRight width={10} height={10} />
          </View>
        )}
      </Button>

      <ActivityButton name={category.name} onPress={onShowActivity} />
    </View>
  );
}

/** The arrow at the end of a row: the category's own transactions. */
export function ActivityButton({
  name,
  onPress,
}: {
  name: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Button
      variant="bare"
      onPress={onPress}
      aria-label={t('Ver as transações de {{name}}', { name })}
      className={css({
        alignSelf: 'stretch',
        flexShrink: 0,
        width: 44,
        minHeight: TARGET,
        padding: 0,
        // The gap beside it and the row's own padding are part of the target.
        margin: '0 -14px 0 -14px',
        borderRadius: 8,
        color: 'var(--dfl-text-3)',
        '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
        '&[data-pressed]': { backgroundColor: PRESSED },
      })}
    >
      <LineIcon name="next" size={18} weight={2.4} />
    </Button>
  );
}
