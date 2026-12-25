import React from 'react';

import { Text } from '@actual-app/components/text';

import { PrivacyFilter } from '#components/PrivacyFilter';
import { formatPlain } from '#insights/format';

import { PENDING } from './budgetMobileMoney';

type BudgetMobileAmountProps = {
  /** Integer minor units as Actual stores them, or `null` while the cell loads. */
  value: number | null;
  /**
   * The figure is what the control around it is for: the plan a press edits,
   * the balance a press moves. While privacy mode hides it, a first tap
   * anywhere on that control then shows the figure and the next one acts — a
   * finger does not have to find one line of small type inside a row that
   * already holds three other targets.
   */
  ownsControl?: boolean;
};

/**
 * The figure's touch target, grown far past its ink. The button around the
 * figure clips its content to its own box, so what is left of the target is
 * exactly that button.
 */
const WHOLE_CONTROL = {
  '@media (any-hover: none)': {
    '&::after': {
      inset: '-40px -100vw',
    },
  },
};

/**
 * An amount in a row of the budget, behind privacy mode, and one word: a
 * phrase breaks before it and never inside. The words around it and the share
 * beside it stay readable, which is why this is the figure alone.
 */
export function BudgetMobileAmount({
  value,
  ownsControl = false,
}: BudgetMobileAmountProps) {
  if (value === null) {
    return PENDING;
  }

  return (
    <Text style={{ whiteSpace: 'nowrap' }}>
      <PrivacyFilter style={ownsControl ? WHOLE_CONTROL : undefined}>
        {formatPlain(value)}
      </PrivacyFilter>
    </Text>
  );
}
