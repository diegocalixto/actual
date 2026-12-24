import React from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';

import { formatNearDay } from '#insights/format';

import { Badge } from './Badge';

/** The day a charge is due: "16 dez", and a mark if it should have come. */
export function DueDay({
  date,
  today,
  isLate,
}: {
  date: string;
  today: string;
  isLate: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Text>
        {formatNearDay(date, today, {
          today: t('hoje'),
          yesterday: t('ontem'),
          tomorrow: t('amanhã'),
        })}
      </Text>
      {isLate && <Badge icon="alert" label={t('Ainda não apareceu')} />}
    </>
  );
}
