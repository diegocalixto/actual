import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';
import { css } from '@emotion/css';

import { IconButton } from '#components/kit/PlaceHead';
import { PLACE_COLORS } from '#components/kit/places';
import { MobilePrivacyToggle } from '#components/mobile/MobilePrivacyToggle';
import { MobilePageHeader } from '#components/Page';

import { formatMonthLabel } from './budgetMobileMoney';

type BudgetMobileTopBarProps = {
  /** `YYYY-MM`. */
  month: string;
  monthBounds: { start: string; end: string };
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onCurrentMonth: () => void;
  onOpenMonthMenu: (month: string) => void;
  onOpenPageMenu: () => void;
};

/**
 * The page's bar, and under it the month: every figure below is a figure for
 * this one. The arrows stop at the budget's bounds; the month opens its own
 * menu, where last month's plan is copied from; and the way back to today
 * appears once there is somewhere to come back from.
 */
export function BudgetMobileTopBar({
  month,
  monthBounds,
  onPrevMonth,
  onNextMonth,
  onCurrentMonth,
  onOpenMonthMenu,
  onOpenPageMenu,
}: BudgetMobileTopBarProps) {
  const { t } = useTranslation();

  return (
    <View
      style={{
        flexShrink: 0,
        color: '#ffffff',
        backgroundColor: PLACE_COLORS.more.top,
      }}
    >
      <MobilePageHeader
        title={t('Orçamento')}
        rightContent={
          <>
            {!monthUtils.isCurrentMonth(month) && (
              <IconButton
                icon="calendar"
                label={t('Ir para o mês atual')}
                onPress={onCurrentMonth}
              />
            )}
            <IconButton
              icon="more"
              label={t('Menu da página de orçamento')}
              onPress={onOpenPageMenu}
            />
            <MobilePrivacyToggle />
          </>
        }
      />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          padding: '0 10px 4px',
        }}
      >
        <IconButton
          icon="back"
          label={t('Mês anterior')}
          isDisabled={month <= monthBounds.start}
          onPress={onPrevMonth}
        />
        <Button
          variant="bare"
          data-month={month}
          aria-label={t('Ações do mês')}
          onPress={() => onOpenMonthMenu(month)}
          className={css({
            minWidth: 160,
            minHeight: 44,
            borderRadius: 999,
            color: 'inherit',
            '&[data-hovered], &[data-pressed]': {
              color: 'inherit',
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
            },
          })}
        >
          <Text style={{ fontSize: 17, fontWeight: 650 }}>
            {formatMonthLabel(month)}
          </Text>
        </Button>
        <IconButton
          icon="next"
          label={t('Próximo mês')}
          isDisabled={month >= monthUtils.subMonths(monthBounds.end, 1)}
          onPress={onNextMonth}
        />
      </View>
    </View>
  );
}
