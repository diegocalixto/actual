import React from 'react';

import type { CSSProperties } from '@actual-app/components/styles';

import { FinancialText } from '#components/FinancialText';
import { PrivacyFilter } from '#components/PrivacyFilter';
import { formatMoney, formatMoneyShort, formatPlain } from '#insights/format';

type Tone = 'plain' | 'soft' | 'good' | 'bad' | 'warn';

const TONES: Record<Tone, string> = {
  plain: 'var(--dfl-text)',
  soft: 'var(--dfl-text-2)',
  good: 'var(--dfl-positive)',
  bad: 'var(--dfl-negative)',
  warn: 'var(--kit-warn)',
};

type AmountProps = {
  /** Integer minor units; `null` while it is not known. */
  value: number | null;
  tone?: Tone;
  /** Drops the cents, for a figure read at a glance. */
  isShort?: boolean;
  /** Drops the currency too, in a list whose total already says it. */
  isBare?: boolean;
  /** Puts a plus in front of money coming in. */
  isSigned?: boolean;
  style?: CSSProperties;
};

/**
 * A figure. A dash while it is unknown, never a zero: zero is a truthful
 * balance, and the app does not know it yet.
 */
export function Amount({
  value,
  tone = 'plain',
  isShort = false,
  isBare = false,
  isSigned = false,
  style,
}: AmountProps) {
  const color = TONES[tone];
  if (value === null) {
    return (
      <FinancialText style={{ color: 'var(--dfl-text-3)', ...style }}>
        —
      </FinancialText>
    );
  }
  const text = isBare
    ? formatPlain(value, isShort)
    : isShort
      ? formatMoneyShort(value)
      : formatMoney(value);
  return (
    <FinancialText style={{ whiteSpace: 'nowrap', color, ...style }}>
      <PrivacyFilter>{isSigned && value > 0 ? `+${text}` : text}</PrivacyFilter>
    </FinancialText>
  );
}
