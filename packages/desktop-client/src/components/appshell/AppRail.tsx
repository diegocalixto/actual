import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import * as Platform from '@actual-app/core/shared/platform';
import { css } from '@emotion/css';

import { BrandMark } from './BrandMark';
import type { NavItem } from './navigation';
import { isNavItemActive, usePrimaryNav } from './navigation';
import { shellColors, shellLayout, shellRadius } from './shellTheme';

/**
 * The desktop navigation.
 *
 * This replaces Actual's 240px resizable text sidebar outright. That sidebar
 * held the budget name styled as a logo, a vertical list of text links, and the
 * full account list with balances — roughly a third of the window spent on
 * chrome, and the single strongest visual signature of the upstream app.
 *
 * The rail is 88px of pure navigation: the product mark and the same five
 * destinations the phone's bar has, "Mais" set apart at the foot. The accounts
 * moved to their own page, where they have room to be read rather than squeezed
 * into a nav column.
 */
export function AppRail() {
  const { t } = useTranslation();
  const location = useLocation();
  const items = usePrimaryNav();
  const isMore = ({ id }: NavItem) => id === 'more';

  // On macOS the window buttons are drawn over the top-left of the frame, which
  // is exactly where the brand mark sits.
  const hasWindowButtons = !Platform.isBrowser && Platform.OS === 'mac';

  return (
    <View
      style={{
        width: shellLayout.railWidth,
        flexShrink: 0,
        alignItems: 'center',
        backgroundColor: shellColors.rail,
        borderRight: `1px solid ${shellColors.railBorder}`,
        paddingTop: hasWindowButtons ? 40 : 14,
        paddingBottom: 14,
        // Electron: let the empty parts of the rail drag the window.
        WebkitAppRegion: 'drag',
        '& button, & a': { WebkitAppRegion: 'no-drag' },
      }}
    >
      {/* The app mark alone: the wordmark lives once, in the header. */}
      <View style={{ paddingBottom: 20 }}>
        <BrandMark size={36} />
      </View>

      <View
        role="navigation"
        aria-label={t('Main')}
        style={{ flex: 1, gap: 4, alignItems: 'center' }}
      >
        {items
          .filter(item => !isMore(item))
          .map(item => (
            <RailItem
              key={item.id}
              item={item}
              isActive={isNavItemActive(item, location.pathname)}
            />
          ))}

        <View style={{ flex: 1 }} />

        {items.filter(isMore).map(item => (
          <RailItem
            key={item.id}
            item={item}
            isActive={isNavItemActive(item, location.pathname)}
          />
        ))}
      </View>
    </View>
  );
}

function RailItem({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const { Icon, label, to } = item;

  return (
    // Not a `NavLink`, which only calls current the address it leads to:
    // "Mais" stands for every page behind it.
    <Link
      to={to}
      aria-current={isActive ? 'page' : undefined}
      className={railTargetClass(isActive)}
    >
      <View style={{ alignItems: 'center', gap: 5 }}>
        <Icon width={19} height={19} />
        <Text style={RAIL_LABEL}>{label}</Text>
      </View>
    </Link>
  );
}

const RAIL_LABEL = {
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: 0.1,
  lineHeight: 1.2,
  textAlign: 'center',
} as const;

function railTargetClass(isActive: boolean) {
  return css({
    display: 'flex',
    width: 64,
    minHeight: 58,
    padding: '9px 4px',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: shellRadius.tile,
    border: '1px solid transparent',
    textDecoration: 'none',
    userSelect: 'none',
    transition: 'background-color .15s ease, color .15s ease',
    backgroundColor: isActive ? shellColors.accentSoft : 'transparent',
    borderColor: isActive ? shellColors.border : 'transparent',
    color: isActive ? shellColors.accent : shellColors.textSecondary,
    '&:hover, &[data-hovered]': {
      backgroundColor: isActive
        ? shellColors.accentSoft
        : shellColors.surfaceSunken,
      color: isActive ? shellColors.accent : shellColors.textPrimary,
    },
  });
}
