import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { PlanHead } from '#components/budget/PlanHead';
import { PlanNudge } from '#components/budget/PlanNudge';
import { Card, CardNote } from '#components/kit/Card';
import { KitPage } from '#components/kit/KitPage';
import { IconButton } from '#components/kit/PlaceHead';

import { EnvelopeActionsPopover } from './EnvelopeActionsPopover';
import { EnvelopeTable } from './EnvelopeTable';
import { useRealBudgetData } from './useRealBudgetData';

/**
 * The Budget on the desktop: the month's figure, the way to another month, and
 * the plan itself. Moving money and renaming are behind each row.
 */
export function V2RealBudget() {
  const { t } = useTranslation();
  const {
    envelopes,
    income,
    isEnvelopesLoading,
    month,
    monthLabel,
    onBudgetAction,
    onBudgetedChange,
    onNextMonth,
    onPreviousMonth,
    onUseAverage,
    sheetName,
    toDistribute,
    totalBudgeted,
    totalSpent,
  } = useRealBudgetData();
  const hasPlan = totalBudgeted !== 0;
  // A month nobody planned would be a list of zeros: it is there on request.
  const [monthByHand, setMonthByHand] = useState<string | null>(null);
  const isListed = hasPlan || monthByHand === month;

  return (
    <KitPage
      title={t('Orçamento')}
      place="more"
      head={
        hasPlan && (
          <PlanHead
            spent={totalSpent}
            planned={totalBudgeted}
            toPlan={toDistribute}
            left={
              income === null || totalSpent === null
                ? null
                : income - totalSpent
            }
          />
        )
      }
      headAside={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <IconButton
            icon="back"
            label={t('Mês anterior')}
            onPress={onPreviousMonth}
          />
          <Text
            data-testid="budget-month"
            style={{
              minWidth: 160,
              fontSize: 17,
              fontWeight: 650,
              textAlign: 'center',
            }}
          >
            {monthLabel}
          </Text>
          <IconButton
            icon="next"
            label={t('Próximo mês')}
            onPress={onNextMonth}
          />
        </View>
      }
    >
      {!hasPlan && (
        <PlanNudge
          month={month}
          onUseAverage={onUseAverage}
          onPlanByHand={isListed ? undefined : () => setMonthByHand(month)}
        />
      )}
      {!isListed ? null : envelopes.length > 0 ? (
        <Card>
          <EnvelopeTable
            envelopes={envelopes}
            onBudgetedChange={onBudgetedChange}
            actions={({ envelopeId, triggerRef, intent, onClose }) => (
              <EnvelopeActionsPopover
                categoryId={envelopeId}
                month={month}
                sheetName={sheetName}
                triggerRef={triggerRef}
                intent={intent}
                isOpen
                onClose={onClose}
                onBudgetAction={onBudgetAction}
              />
            )}
          />
        </Card>
      ) : (
        !isEnvelopesLoading && (
          <CardNote>
            <Trans>Nenhuma categoria de despesa neste mês.</Trans>
          </CardNote>
        )
      )}
    </KitPage>
  );
}
