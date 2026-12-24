import { useTranslation } from 'react-i18next';

import { agreesWithBank } from '@actual-app/core/shared/autopilot/plan';
import type { AccountCheck } from '@actual-app/core/shared/autopilot/types';

import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { formatMoney } from '#insights/format';

type BankCheck = {
  agrees: boolean;
  /** Something to look into, rather than something to wait for. */
  isWarning: boolean;
  text: string;
};

/**
 * Whether the app adds up to what the bank says, and to which side if not;
 * `null` for an account kept by hand, which has no bank to agree with.
 */
export function useBankCheck(
  check: AccountCheck | null,
  isCard: boolean,
): BankCheck | null {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  if (check === null) {
    return null;
  }
  if (agreesWithBank(check)) {
    return {
      agrees: true,
      isWarning: false,
      text: t('Confere com o banco'),
    };
  }

  const amount = isPrivate ? '•••' : formatMoney(Math.abs(check.difference));
  const isMissingHere = check.difference > 0;
  if (isCard && isMissingHere) {
    // A card counts a purchase as it is made and lists it days later.
    return {
      agrees: false,
      isWarning: false,
      text: t('{{amount}} o banco ainda não detalhou', { amount }),
    };
  }
  return {
    agrees: false,
    isWarning: true,
    text:
      isCard || isMissingHere
        ? t('{{amount}} a menos no banco', { amount })
        : t('{{amount}} a mais no banco', { amount }),
  };
}
