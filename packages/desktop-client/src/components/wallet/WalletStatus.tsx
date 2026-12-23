import React from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import * as monthUtils from '@actual-app/core/shared/months';

import { hasBillDue } from '#insights/cardBill';
import type { CardBill } from '#insights/cardBill';
import { formatDay, formatNearDay } from '#insights/format';
import type { WalletAccount } from '#insights/useInsights';

import { BankCheck } from './BankCheck';

/** The one thing to know about an account: a bill due, else the bank agrees. */
export function WalletStatus({ entry }: { entry: WalletAccount }) {
  const { card, check, isCard } = entry;
  return hasBillDue(card) ? (
    <DueDate card={card} dueDate={card.dueDate} />
  ) : (
    <BankCheck check={check} isCard={isCard} />
  );
}

function DueDate({ card, dueDate }: { card: CardBill; dueDate: string }) {
  const { t } = useTranslation();
  const day = card.isDueDateEstimated
    ? formatDay(dueDate)
    : formatNearDay(dueDate, monthUtils.currentDay(), {
        today: t('hoje'),
        yesterday: t('ontem'),
        tomorrow: t('amanhã'),
      });

  return (
    <Text style={{ color: card.isOverdue ? 'var(--dfl-negative)' : undefined }}>
      {card.isOverdue
        ? t('Venceu {{day}}', { day })
        : card.isDueDateEstimated
          ? t('Vence por volta de {{day}}', { day })
          : t('Vence {{day}}', { day })}
    </Text>
  );
}
