import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { CHECK_TOLERANCE } from '@actual-app/core/shared/autopilot/plan';
import type { AccountCheck } from '@actual-app/core/shared/autopilot/types';

import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { formatMoney } from '#insights/format';

/** Whether the app adds up to what the bank says, in a few words. */
export function BankCheck({ check }: { check: AccountCheck | null }) {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  if (check === null) {
    return <Trans>Lançada à mão</Trans>;
  }
  if (Math.abs(check.difference) < CHECK_TOLERANCE) {
    return <Trans>Confere com o banco</Trans>;
  }
  return (
    <Text style={{ color: 'var(--kit-warn)' }}>
      {t('{{amount}} diferente do banco', {
        amount: isPrivate ? '•••' : formatMoney(Math.abs(check.difference)),
      })}
    </Text>
  );
}
