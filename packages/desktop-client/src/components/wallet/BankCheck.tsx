import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { agreesWithBank } from '@actual-app/core/shared/autopilot/plan';
import type { AccountCheck } from '@actual-app/core/shared/autopilot/types';

import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { formatMoney } from '#insights/format';

type BankCheckProps = { check: AccountCheck | null; isCard: boolean };

/** Whether the app adds up to what the bank says, and to which side if not. */
export function BankCheck({ check, isCard }: BankCheckProps) {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  if (check === null) {
    return <Trans>Lançada à mão</Trans>;
  }
  if (agreesWithBank(check)) {
    return <Trans>Confere com o banco</Trans>;
  }

  const amount = isPrivate ? '•••' : formatMoney(Math.abs(check.difference));
  const isMissingHere = check.difference > 0;
  if (isCard && isMissingHere) {
    // A card counts a purchase as it is made and lists it days later: nothing
    // to look into, so not in the color of what there is.
    return t('Faltam {{amount}} que o banco ainda não listou', { amount });
  }
  return (
    <Text style={{ color: 'var(--kit-warn)' }}>
      {isCard || isMissingHere
        ? t('{{amount}} a menos no banco', { amount })
        : t('{{amount}} a mais no banco', { amount })}
    </Text>
  );
}
