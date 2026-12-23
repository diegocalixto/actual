import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { usePrivacyMode } from '#hooks/usePrivacyMode';
import {
  formatMoneyShort,
  formatMonth,
  formatShortMonth,
} from '#insights/format';

type MonthBarsProps = {
  /** Oldest first. */
  months: ReadonlyArray<{ month: string; amount: number }>;
  selected: string;
  /** The month under way, drawn hatched: it is not over. */
  current: string;
  onSelect: (month: string) => void;
};

const HEIGHT = 92;

/**
 * The months side by side, and the way to go from one to another. The bars are
 * the control, so there is no separate date picker to explain; each is as wide
 * as its share of the row and tall enough to hit even in a month of little
 * spending.
 */
export function MonthBars({
  months,
  selected,
  current,
  onSelect,
}: MonthBarsProps) {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  const biggest = Math.max(1, ...months.map(({ amount }) => amount));

  return (
    <View
      role="group"
      aria-label={t('Gastos por mês')}
      style={{ flexDirection: 'row', alignItems: 'stretch', gap: 6 }}
    >
      {months.map(({ month, amount }) => {
        const isSelected = month === selected;
        const height = Math.max(6, (Math.max(0, amount) / biggest) * HEIGHT);
        const fill = isSelected ? 'var(--kit-accent)' : '#33425a';
        return (
          <Button
            key={month}
            variant="bare"
            aria-pressed={isSelected}
            aria-label={
              isPrivate
                ? formatMonth(month)
                : `${formatMonth(month)}: ${formatMoneyShort(amount)}`
            }
            onPress={() => onSelect(month)}
            className={css({
              flex: 1,
              minWidth: 0,
              padding: '6px 0 4px',
              border: 0,
              borderRadius: 12,
              backgroundColor: 'transparent',
              '&[data-hovered]': { backgroundColor: 'var(--dfl-inset)' },
            })}
          >
            <View style={{ width: '100%', alignItems: 'center', gap: 6 }}>
              <View style={{ height: HEIGHT, justifyContent: 'flex-end' }}>
                <View
                  style={{
                    width: 26,
                    height,
                    borderRadius: 7,
                    ...(month === current
                      ? {
                          backgroundImage: `repeating-linear-gradient(135deg, ${fill} 0 5px, color-mix(in srgb, ${fill} 62%, transparent) 5px 9px)`,
                        }
                      : { backgroundColor: fill }),
                  }}
                />
              </View>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: isSelected ? 700 : 500,
                  color: isSelected ? 'var(--dfl-text)' : 'var(--dfl-text-2)',
                }}
              >
                {formatShortMonth(month)}
              </Text>
            </View>
          </Button>
        );
      })}
    </View>
  );
}
