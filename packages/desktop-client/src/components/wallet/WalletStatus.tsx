import React from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import * as monthUtils from '@actual-app/core/shared/months';

import { formatDay, formatNearDay } from '#insights/format';
import type { WalletAccount } from '#insights/useInsights';

import { BankCheck } from './BankCheck';

/** The one thing to know about an account: a bill due, else the bank agrees. */
export function WalletStatus({ entry }: { entry: WalletAccount }) {
  const { t } = useTranslation();
  const { card, check } = entry;

  if (!card || card.dueDate === null || card.owed <= 0) {
    return <BankCheck check={check} />;
  }

  const day = card.isDueDateEstimated
    ? formatDay(card.dueDate)
    : formatNearDay(card.dueDate, monthUtils.currentDay(), {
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
