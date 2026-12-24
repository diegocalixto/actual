import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { usePrivacyMode } from '#hooks/usePrivacyMode';
import {
  formatMoneyShort,
  formatMonth,
  formatShortMonth,
} from '#insights/format';

import { LineIcon } from './LineIcon';

type Bar = {
  month: string;
  amount: number;
  /** Drawn beside it, fainter: what went out, next to what came in. */
  against?: number;
};

type MonthBarsProps = {
  /** Oldest first. */
  months: readonly Bar[];
  selected: string;
  onSelect: (month: string) => void;
};

/** Half a year side by side still leaves each bar wide enough for a thumb. */
const SHOWN = 6;
/** How far one press goes back. */
const STEP = 3;
const HEIGHT = 74;

/**
 * The months side by side, and the way to go from one to another: the bars
 * are the control, so there is no separate date picker to explain. Drawn on a
 * place's colour like the drawings are, the open month in white and the rest
 * in half white.
 */
export function MonthBars({ months, selected, onSelect }: MonthBarsProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const isPrivate = usePrivacyMode();
  const [end, setEnd] = useState(() => {
    const index = months.findIndex(({ month }) => month === selected);
    // Opened on an old month, the row opens on it too.
    return index >= 0 && index < months.length - SHOWN
      ? index + 1
      : months.length;
  });
  const last = Math.max(Math.min(SHOWN, months.length), end);
  const first = Math.max(0, last - SHOWN);
  const shown = months.slice(first, last);
  const biggest = Math.max(
    1,
    ...months.flatMap(({ amount, against = 0 }) => [amount, against]),
  );

  const describe = ({ month, amount, against }: Bar) => {
    if (isPrivate) {
      return formatMonth(month);
    }
    return against === undefined
      ? `${formatMonth(month)}: ${formatMoneyShort(amount)}`
      : t('{{month}}: entrou {{income}}, saiu {{spending}}', {
          month: formatMonth(month),
          income: formatMoneyShort(amount),
          spending: formatMoneyShort(against),
        });
  };

  return (
    <View
      role="group"
      aria-label={t('Meses')}
      style={{
        flexDirection: 'row',
        alignItems: 'stretch',
        ...(isNarrowWidth
          ? { margin: '0 -8px -8px' }
          : { flex: '0 1 480px', minWidth: 320 }),
      }}
    >
      {first > 0 && (
        <Turn
          icon="back"
          label={t('Meses anteriores')}
          onPress={() => setEnd(Math.max(SHOWN, last - STEP))}
        />
      )}
      {shown.map(bar => {
        const { month, amount, against } = bar;
        const isSelected = month === selected;
        const isPair = against !== undefined;
        return (
          <Button
            key={month}
            variant="bare"
            aria-pressed={isSelected}
            aria-label={describe(bar)}
            onPress={() => onSelect(month)}
            className={css({
              flex: 1,
              minWidth: 0,
              padding: '6px 0',
              border: 0,
              borderRadius: 14,
              color: 'inherit',
              backgroundColor: 'transparent',
              '&[data-hovered], &[data-pressed]': {
                color: 'inherit',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            })}
          >
            <View style={{ width: '100%', alignItems: 'center', gap: 7 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  gap: 3,
                  height: HEIGHT,
                }}
              >
                <Column
                  share={amount / biggest}
                  width={isPair ? 16 : 32}
                  opacity={isSelected ? 1 : 0.36}
                />
                {isPair && (
                  <Column
                    share={against / biggest}
                    width={16}
                    opacity={isSelected ? 0.55 : 0.2}
                  />
                )}
              </View>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: isSelected ? 700 : 550,
                  opacity: isSelected ? 1 : 0.82,
                }}
              >
                {formatShortMonth(month)}
              </Text>
            </View>
          </Button>
        );
      })}
      {last < months.length && (
        <Turn
          icon="next"
          label={t('Meses seguintes')}
          onPress={() => setEnd(Math.min(months.length, last + STEP))}
        />
      )}
    </View>
  );
}

function Column({
  share,
  width,
  opacity,
}: {
  share: number;
  width: number;
  opacity: number;
}) {
  return (
    <View
      style={{
        width,
        height: Math.max(7, Math.min(1, Math.max(0, share)) * HEIGHT),
        borderRadius: width > 20 ? 9 : 6,
        backgroundColor: `rgba(255, 255, 255, ${opacity})`,
        transition: 'background-color .15s ease',
      }}
    />
  );
}

function Turn({
  icon,
  label,
  onPress,
}: {
  icon: 'back' | 'next';
  label: string;
  onPress: () => void;
}) {
  return (
    <Button
      variant="bare"
      aria-label={label}
      onPress={onPress}
      className={css({
        flexShrink: 0,
        width: 30,
        padding: 0,
        border: 0,
        borderRadius: 14,
        color: 'inherit',
        '&[data-hovered], &[data-pressed]': {
          color: 'inherit',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
        },
      })}
    >
      <LineIcon name={icon} size={20} weight={2.4} />
    </Button>
  );
}
