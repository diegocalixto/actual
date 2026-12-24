import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import * as Platform from '@actual-app/core/shared/platform';
import { css } from '@emotion/css';

import { Glyph } from '#components/kit/Glyph';
import { usePlace } from '#hooks/usePlace';

import { BrandMark } from './BrandMark';
import type { NavItem } from './navigation';
import { usePrimaryNav } from './navigation';
import { shellColors, shellLayout } from './shellTheme';

/**
 * The desktop navigation: the product mark, the same places the buttons of
 * Início open, and "Mais" set apart at the foot. Each is drawn the same as its
 * button, and the one that is open takes that button's colour.
 */
export function AppRail() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const place = usePlace();
  const items = usePrimaryNav();
  // Before the first navigation settles, "/" is nowhere yet.
  const activeId = pathname === '/' ? null : (place ?? 'home');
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
        overflowY: 'auto',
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
      <View style={{ flexShrink: 0, paddingBottom: 18 }}>
        <BrandMark size={36} />
      </View>

      <View
        role="navigation"
        aria-label={t('Main')}
        style={{ flex: '1 0 auto', gap: 4, alignItems: 'center' }}
      >
        {items
          .filter(item => !isMore(item))
          .map(item => (
            <RailItem
              key={item.id}
              item={item}
              isActive={item.id === activeId}
            />
          ))}

        <View style={{ flex: 1 }} />

        {items.filter(isMore).map(item => (
          <RailItem key={item.id} item={item} isActive={item.id === activeId} />
        ))}
      </View>
    </View>
  );
}

function RailItem({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const { look, label, to } = item;

  return (
    // Not a `NavLink`, which only calls current the address it leads to: a
    // place stands for every page inside it.
    <Link
      to={to}
      aria-current={isActive ? 'page' : undefined}
      className={css({
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        width: 78,
        minHeight: 64,
        gap: 6,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 18,
        textDecoration: 'none',
        userSelect: 'none',
        color: isActive ? '#ffffff' : shellColors.textSecondary,
        backgroundColor: isActive ? look.color : 'transparent',
        transition: 'background-color .15s ease',
        '& svg': { opacity: isActive ? 1 : 0.62, transition: 'opacity .15s' },
        '&:hover': {
          color: isActive ? '#ffffff' : shellColors.textPrimary,
          backgroundColor: isActive ? look.color : shellColors.surfaceSunken,
        },
        '&:hover svg': { opacity: 1 },
      })}
    >
      <Glyph
        name={look.glyph}
        size={27}
        ground={isActive ? look.color : shellColors.rail}
      />
      <Text
        style={{
          fontSize: 11,
          fontWeight: 600,
          lineHeight: 1.2,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Link>
  );
}
