import React from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { LineIcon } from '#components/kit/LineIcon';
import { HeadFigure } from '#components/kit/PlaceHead';
import { formatDay } from '#insights/format';
import type { Payday } from '#insights/payday';

type TodayHeroProps = {
  /** What is in the accounts once the cards are paid; `null` until known. */
  total: number | null;
  payday: Payday | null;
  /** What should still be charged before that salary, positive. */
  expected: number;
  /** At the end of the line, on the desktop. */
  trailing?: ReactNode;
};

/**
 * How much there is, once what is already owed on the cards is paid, and what
 * that means until the next salary: so much a day, or that more is on its way
 * than there is. The two parts of the sum are on the buttons right below.
 */
export function TodayHero({
  total,
  payday,
  expected,
  trailing,
}: TodayHeroProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  // Below zero there is nothing to spread over the days that are left.
  const hasForecast = payday !== null && total !== null && total > 0;

  return (
    <View
      role="group"
      aria-label={t('Seu dinheiro, já sem os cartões')}
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 24,
        padding: isNarrowWidth ? '10px 4px 8px' : '8px 6px 2px',
      }}
    >
      <View
        style={{ flex: 1, minWidth: 0, gap: 11, containerType: 'inline-size' }}
      >
        <HeadFigure
          value={total}
          size={isNarrowWidth ? 54 : 60}
          color={total !== null && total < 0 ? '#ff8f84' : '#ffffff'}
        />
        {hasForecast && (
          <UntilPayday total={total} expected={expected} payday={payday} />
        )}
      </View>
      {trailing}
    </View>
  );
}

function UntilPayday({
  total,
  expected,
  payday,
}: {
  total: number;
  expected: number;
  payday: Payday;
}) {
  const { t } = useTranslation();
  const free = total - expected;
  const isShort = free <= 0;
  const day = formatDay(payday.date);
  const isCounted = !payday.isLate && payday.daysLeft > 1;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        fontSize: 15.5,
        fontWeight: 550,
        color: isShort ? 'var(--kit-warn)' : '#b9c4d6',
      }}
    >
      <LineIcon name="calendar" size={20} />
      <Text>
        <Amount
          value={
            isShort ? expected : Math.floor(free / Math.max(1, payday.daysLeft))
          }
          isShort
          style={{ color: isShort ? 'inherit' : '#ffffff', fontWeight: 700 }}
        />{' '}
        {isShort
          ? payday.isLate
            ? t('a pagar, e o salário atrasou')
            : t('a pagar até {{day}}', { day })
          : isCounted
            ? t('por dia até {{day}}', { day })
            : payday.isLate
              ? t('livres, e o salário atrasou')
              : payday.daysLeft === 0
                ? t('livres, e o salário cai hoje')
                : t('livres, e o salário cai amanhã')}
      </Text>
    </View>
  );
}
