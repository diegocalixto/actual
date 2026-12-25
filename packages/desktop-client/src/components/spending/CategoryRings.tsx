import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { Amount } from '#components/kit/Amount';
import { IconTile } from '#components/kit/IconTile';
import { lookForCategory } from '#components/kit/looks';
import type { CategorySpending } from '#insights/spending';

const RING = 86;
const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;
/** Short of nothing: a category in the list was spent on. */
const SMALLEST_ARC = 0.012;

/**
 * Where the money went, in drawings: one for each category, the biggest
 * first, with its share of the whole drawn around it.
 */
export function CategoryRings({
  categories,
  total,
  selected,
  onOpen,
}: {
  categories: readonly CategorySpending[];
  total: number;
  selected?: string | null;
  onOpen: (category: string) => void;
}) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();

  return (
    <View
      style={{
        display: 'grid',
        flexShrink: 0,
        gridTemplateColumns: isNarrowWidth
          ? 'repeat(3, minmax(0, 1fr))'
          : 'repeat(auto-fill, minmax(124px, 1fr))',
        gap: isNarrowWidth ? '10px 2px' : '10px 6px',
      }}
    >
      {categories.map(({ id, name, amount }) => {
        const look = lookForCategory({ id, name });
        const share = Math.max(
          SMALLEST_ARC,
          Math.min(1, amount / Math.max(1, total)),
        );
        return (
          <Button
            key={id}
            variant="bare"
            onPress={() => onOpen(id)}
            aria-pressed={selected === undefined ? undefined : id === selected}
            className={css({
              minWidth: 0,
              // Names of one line and of two, and their rings side by side.
              alignItems: 'flex-start',
              padding: '10px 2px 12px',
              border: 0,
              borderRadius: 22,
              color: 'var(--dfl-text)',
              backgroundColor:
                id === selected ? 'var(--dfl-inset)' : 'transparent',
              '&[data-hovered], &[data-pressed]': {
                color: 'var(--dfl-text)',
                backgroundColor: 'var(--dfl-inset)',
              },
            })}
          >
            <View style={{ width: '100%', alignItems: 'center' }}>
              <View
                style={{
                  position: 'relative',
                  width: RING,
                  height: RING,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  aria-hidden="true"
                  focusable="false"
                  viewBox={`0 0 ${RING} ${RING}`}
                  style={{ position: 'absolute', inset: 0 }}
                >
                  <g
                    fill="none"
                    strokeWidth="5"
                    transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
                  >
                    <circle
                      cx={RING / 2}
                      cy={RING / 2}
                      r={RADIUS}
                      stroke="rgba(150, 180, 215, 0.14)"
                    />
                    <circle
                      cx={RING / 2}
                      cy={RING / 2}
                      r={RADIUS}
                      stroke={look.color}
                      strokeLinecap="round"
                      strokeDasharray={`${LENGTH * share} ${LENGTH}`}
                    />
                  </g>
                </svg>
                <IconTile look={look} size={63} isRound />
              </View>
              <Amount
                value={amount}
                isBare
                isShort
                style={{
                  marginTop: 8,
                  fontSize: 17,
                  fontWeight: 700,
                  letterSpacing: -0.3,
                }}
              />
              <Text
                style={{
                  width: '100%',
                  marginTop: 2,
                  padding: '0 4px',
                  fontSize: 13,
                  fontWeight: 500,
                  lineHeight: 1.25,
                  textAlign: 'center',
                  color: 'var(--dfl-text-2)',
                  // Two lines at most, so a long name is still read whole.
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  whiteSpace: 'normal',
                }}
              >
                {name ?? t('Sem categoria')}
              </Text>
            </View>
          </Button>
        );
      })}
    </View>
  );
}
