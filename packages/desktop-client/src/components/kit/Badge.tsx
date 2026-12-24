import React from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { LineIcon } from './LineIcon';
import type { LineIconName } from './LineIcon';

/** What lights a button or a number: something there waits for a person. */
export const LIGHT = '#ffd166';

const TONES = {
  warn: { color: 'var(--kit-warn)', backgroundColor: 'var(--kit-warn-soft)' },
  good: {
    color: 'var(--dfl-positive)',
    backgroundColor: 'var(--kit-good-soft)',
  },
  accent: { color: '#b9a3ff', backgroundColor: 'var(--kit-accent-soft)' },
} as const;

/** One mark or one word on a row that is not like the others. */
export function Badge({
  icon,
  label,
  tone = 'warn',
  children,
}: {
  icon?: LineIconName;
  /** What the mark means, for whoever does not see it. */
  label: string;
  tone?: keyof typeof TONES;
  children?: ReactNode;
}) {
  return (
    <View
      role="img"
      aria-label={label}
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        minWidth: 24,
        height: 22,
        padding: '0 6px',
        borderRadius: 8,
        fontSize: 12.5,
        fontWeight: 700,
        ...TONES[tone],
      }}
    >
      {icon && <LineIcon name={icon} size={14} weight={3} />}
      {children}
    </View>
  );
}

/** How many answers are waited for: the one number that asks for something. */
export function Count({ value }: { value: number }) {
  const { t } = useTranslation();
  return (
    <Text
      aria-label={t('{{number}} sem categoria', { number: value })}
      style={{
        display: 'block',
        minWidth: 26,
        height: 26,
        padding: '0 7px',
        borderRadius: 999,
        fontSize: 14.5,
        fontWeight: 750,
        lineHeight: '26px',
        textAlign: 'center',
        color: '#3b2400',
        backgroundColor: LIGHT,
      }}
    >
      {value}
    </Text>
  );
}
