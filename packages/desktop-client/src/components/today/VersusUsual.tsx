import React from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';

import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { formatDay, formatMoneyShort } from '#insights/format';

/** Closer than this, the month is simply like the others. */
const SAME = 0.05;

/**
 * The spending set against the months before, in words: a percentage would ask
 * the reader to remember what it is a percentage of.
 */
export function VersusUsual({
  spent,
  usual,
  until,
  isWholeMonth = false,
}: {
  spent: number;
  usual: number | null;
  /** The last day compared, when it is not today: the banks were not read since. */
  until: string | null;
  /** The month is over, so it is compared with whole months. */
  isWholeMonth?: boolean;
}) {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  if (usual === null || usual <= 0) {
    return null;
  }

  const difference = spent - usual;
  const isSame = Math.abs(difference) < usual * SAME;
  const day = until === null ? t('hoje') : formatDay(until);
  const amount = isPrivate ? '•••' : formatMoneyShort(Math.abs(difference));
  const text = isSame
    ? isWholeMonth
      ? t('Como nos outros meses')
      : t('No ritmo de sempre')
    : isWholeMonth
      ? difference < 0
        ? t('{{amount}} abaixo do normal', { amount })
        : t('{{amount}} acima do normal', { amount })
      : difference < 0
        ? t('{{amount}} abaixo do normal até {{day}}', { amount, day })
        : t('{{amount}} acima do normal até {{day}}', { amount, day });

  return (
    <Text
      style={{
        fontSize: 13.5,
        fontWeight: 550,
        color: isSame
          ? 'var(--dfl-text-2)'
          : difference < 0
            ? 'var(--dfl-positive)'
            : 'var(--kit-warn)',
      }}
    >
      {text}
    </Text>
  );
}
