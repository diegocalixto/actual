import React from 'react';
import { Link } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { Count } from './Badge';
import { IconTile } from './IconTile';
import type { Look } from './looks';

export type GlyphLink = {
  id: string;
  label: string;
  to: string;
  look: Look;
  /** How many answers are waited for behind it. */
  count?: number;
};

/** Ways into other screens: a drawing and a name for each, and nothing else. */
export function GlyphLinks({
  links,
  columns = 3,
}: {
  links: readonly GlyphLink[];
  /** Side by side on a phone; the desktop fits as many as there is room for. */
  columns?: 3 | 4;
}) {
  const { isNarrowWidth } = useResponsive();
  const isTight = isNarrowWidth && columns === 4;
  return (
    <View
      role="list"
      style={{
        display: 'grid',
        gridTemplateColumns: isNarrowWidth
          ? `repeat(${columns}, minmax(0, 1fr))`
          : 'repeat(auto-fill, minmax(150px, 1fr))',
        gap: isNarrowWidth ? '8px 4px' : 14,
      }}
    >
      {links.map(({ id, label, to, look, count = 0 }) => (
        <View key={id} role="listitem">
          <Link
            to={to}
            className={css({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: isTight ? 9 : 11,
              minWidth: 0,
              padding: isTight ? '12px 2px' : '14px 4px',
              borderRadius: 24,
              color: 'var(--dfl-text)',
              textDecoration: 'none',
              WebkitTapHighlightColor: 'transparent',
              '&:hover, &:active': { backgroundColor: 'var(--dfl-inset)' },
            })}
          >
            <View style={{ position: 'relative' }}>
              <IconTile look={look} size={isTight ? 58 : 70} />
              {count > 0 && (
                <View style={{ position: 'absolute', top: -7, right: -7 }}>
                  <Count value={count} />
                </View>
              )}
            </View>
            <Text
              style={{
                fontSize: isTight ? 13 : 14,
                fontWeight: 600,
                lineHeight: 1.25,
                textAlign: 'center',
              }}
            >
              {label}
            </Text>
          </Link>
        </View>
      ))}
    </View>
  );
}
