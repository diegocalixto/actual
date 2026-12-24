import React from 'react';
import { useTranslation } from 'react-i18next';

import * as monthUtils from '@actual-app/core/shared/months';

import { HeadChip } from '#components/kit/PlaceHead';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { hasBillDue } from '#insights/cardBill';
import { formatMoneyShort, formatNearDay } from '#insights/format';
import type { WalletAccount } from '#insights/useInsights';

import { useBankCheck } from './useBankCheck';

/**
 * What there is to know of an account besides its figure: the day a bill is
 * due, whether the bank says the same, and, for a card, why the bank's own app
 * may show another amount.
 */
export function WalletChips({ entry }: { entry: WalletAccount }) {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  const { card, check, isCard } = entry;
  const bank = useBankCheck(check, isCard);
  const inTransit = check?.inTransit ?? 0;

  return (
    <>
      {hasBillDue(card) && (
        <HeadChip icon="calendar" tone={card.isOverdue ? 'bad' : 'plain'}>
          {formatNearDay(card.dueDate, monthUtils.currentDay(), {
            today: t('hoje'),
            yesterday: t('ontem'),
            tomorrow: t('amanhã'),
          })}
        </HeadChip>
      )}
      {bank && (!bank.agrees || !hasBillDue(card)) && (
        <HeadChip
          icon={bank.agrees ? 'check' : undefined}
          tone={bank.isWarning ? 'warn' : 'plain'}
        >
          {bank.text}
        </HeadChip>
      )}
      {inTransit > 0 && (
        <HeadChip icon="check">
          {isPrivate
            ? t('pagamento já contado')
            : t('{{amount}} já pagos', { amount: formatMoneyShort(inTransit) })}
        </HeadChip>
      )}
    </>
  );
}
