import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { css } from '@emotion/css';

import { PlanHead } from '#components/budget/PlanHead';
import { PlaceHead } from '#components/kit/PlaceHead';
import { useSheetValue } from '#hooks/useSheetValue';
import { envelopeBudget } from '#spreadsheet/bindings';

import { useBudgetMobileTotals } from './useBudgetMobileTotals';
import type { BudgetMobileTotals } from './useBudgetMobileTotals';

type BudgetMobileSummaryProps = {
  month: string;
  budgetType: 'envelope' | 'tracking';
  /** Opens the month's own summary, where the engine lays its figures out. */
  onShowBudgetSummary: () => void;
};

/**
 * The month's plan, on the bar's colour. Without one there is nothing to
 * measure against, and this is only the end of the bar above it.
 */
export function BudgetMobileSummary({
  month,
  budgetType,
  onShowBudgetSummary,
}: BudgetMobileSummaryProps) {
  const { t } = useTranslation();
  const totals = useBudgetMobileTotals(month, budgetType);
  if (totals.planned === 0) {
    return <PlaceHead place="more" title={t('Orçamento')} />;
  }

  return (
    <PlaceHead place="more" title={t('Orçamento')}>
      <Button
        variant="bare"
        aria-label={t('Abrir o resumo do orçamento do mês')}
        onPress={onShowBudgetSummary}
        className={css({
          display: 'block',
          width: '100%',
          padding: 0,
          border: 0,
          color: 'inherit',
          textAlign: 'left',
          whiteSpace: 'normal',
          '&[data-hovered], &[data-pressed]': { color: 'inherit' },
        })}
      >
        {budgetType === 'envelope' ? (
          <EnvelopeHead totals={totals} />
        ) : (
          <Head totals={totals} toPlan={null} />
        )}
      </Button>
    </PlaceHead>
  );
}

/** On its own: a tracking budget has no such cell to subscribe to. */
function EnvelopeHead({ totals }: { totals: BudgetMobileTotals }) {
  const toPlan = useSheetValue<'envelope-budget', 'to-budget'>(
    envelopeBudget.toBudget,
  );
  return <Head totals={totals} toPlan={toPlan} />;
}

function Head({
  totals: { spent, planned, monthBalance },
  toPlan,
}: {
  totals: BudgetMobileTotals;
  toPlan: number | null;
}) {
  return (
    <PlanHead
      spent={spent}
      planned={planned}
      toPlan={toPlan}
      left={monthBalance}
    />
  );
}
