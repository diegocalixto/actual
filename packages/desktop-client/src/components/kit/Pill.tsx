import React from 'react';
import type { ReactNode } from 'react';

import { Text } from '@actual-app/components/text';

type PillTone = 'neutral' | 'good' | 'warn' | 'bad' | 'accent';

const PILLS: Record<PillTone, { color: string; backgroundColor: string }> = {
  neutral: {
    color: 'var(--dfl-text-2)',
    backgroundColor: 'rgba(150, 180, 215, 0.1)',
  },
  good: {
    color: 'var(--dfl-positive)',
    backgroundColor: 'var(--kit-good-soft)',
  },
  warn: { color: 'var(--kit-warn)', backgroundColor: 'var(--kit-warn-soft)' },
  bad: { color: 'var(--dfl-negative)', backgroundColor: 'var(--kit-bad-soft)' },
  accent: {
    color: 'var(--kit-accent)',
    backgroundColor: 'var(--kit-accent-soft)',
  },
};

/** A short state: "em dobro", "subiu". */
export function Pill({
  tone = 'neutral',
  children,
}: {
  tone?: PillTone;
  children: ReactNode;
}) {
  return (
    <Text
      style={{
        display: 'inline-block',
        flexShrink: 0,
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        ...PILLS[tone],
      }}
    >
      {children}
    </Text>
  );
}
