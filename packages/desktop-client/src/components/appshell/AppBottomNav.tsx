import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import {
  releaseNotificationInset,
  setNotificationInset,
} from '#notifications/notificationsSlice';
import { useDispatch } from '#redux';

import type { NavItem } from './navigation';
import { isNavItemActive, usePrimaryNav } from './navigation';
import { shellColors } from './shellTheme';

/**
 * The iOS home indicator occupies the bottom strip of the screen, and the app
 * opts into `viewport-fit=cover`, so the bar is laid out underneath it. The
 * inset is reserved below the row rather than inside it, so the row keeps its
 * full height and the targets clear the indicator. Collapses to nothing
 * wherever the inset resolves to 0.
 */
const SAFE_AREA_BOTTOM = 'env(safe-area-inset-bottom, 0px)';

const ROW_HEIGHT = 58;

/** Height of the bar itself, excluding the safe-area inset below it. */
export const MOBILE_NAV_HEIGHT = ROW_HEIGHT;

/**
 * What a page must leave free at its bottom to clear the bar. Pages reserve
 * this rather than `MOBILE_NAV_HEIGHT` so their last row also clears the home
 * indicator.
 */
export const MOBILE_NAV_SPACER = `calc(${MOBILE_NAV_HEIGHT}px + ${SAFE_AREA_BOTTOM})`;

/** How far from the foot of the screen a notice is shown: clear of the bar. */
const NOTIFICATION_BOTTOM_INSET = `calc(${MOBILE_NAV_HEIGHT + 12}px + ${SAFE_AREA_BOTTOM})`;

/**
 * The mobile navigation: the five destinations of the product, always in the
 * same place.
 *
 * There was a raised button in the middle to record a transaction. Every
 * transaction now arrives from the banks, so the most prominent target on the
 * screen was the one never needed; recording by hand lives in Contas.
 */
export function AppBottomNav() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const location = useLocation();
  const items = usePrimaryNav();
  const dispatch = useDispatch();

  useEffect(() => {
    if (!isNarrowWidth) {
      return;
    }

    const inset = { bottom: NOTIFICATION_BOTTOM_INSET };
    dispatch(setNotificationInset({ inset }));
    return () => {
      dispatch(releaseNotificationInset({ inset }));
    };
  }, [dispatch, isNarrowWidth]);

  if (!isNarrowWidth) {
    return null;
  }

  return (
    <View
      role="navigation"
      aria-label={t('Main')}
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        flexDirection: 'row',
        alignItems: 'flex-start',
        height: `calc(${ROW_HEIGHT}px + ${SAFE_AREA_BOTTOM})`,
        paddingBottom: SAFE_AREA_BOTTOM,
        backgroundColor: shellColors.rail,
        borderTop: `1px solid ${shellColors.railBorder}`,
      }}
    >
      {items.map(item => (
        <TabLink
          key={item.id}
          item={item}
          isActive={isNavItemActive(item, location.pathname)}
        />
      ))}
    </View>
  );
}

function TabLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const { Icon, label, to } = item;

  return (
    // Not a `NavLink`, which only calls current the address it leads to:
    // "Mais" stands for every page behind it.
    <Link
      to={to}
      aria-current={isActive ? 'page' : undefined}
      className={css({
        flex: '1 1 0',
        minWidth: 0,
        height: ROW_HEIGHT,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textDecoration: 'none',
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        color: isActive ? shellColors.accent : shellColors.textSecondary,
        '&:active': { backgroundColor: shellColors.surfaceSunken },
      })}
    >
      <View style={{ alignItems: 'center', gap: 5 }}>
        <Icon width={20} height={20} />
        <Text
          style={{
            fontSize: 10.5,
            fontWeight: 600,
            lineHeight: 1.2,
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
      </View>
    </Link>
  );
}
