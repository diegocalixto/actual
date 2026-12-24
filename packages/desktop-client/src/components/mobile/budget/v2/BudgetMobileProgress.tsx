import React from 'react';

import { View } from '@actual-app/components/view';

type BudgetMobileProgressProps = {
  /** Whole percent. Values above 100 fill the bar; `null` leaves it empty. */
  percent: number | null;
  tone: string;
};

/** The share of a plan that is gone, drawn: the same fact as the text by it. */
export function BudgetMobileProgress({
  percent,
  tone,
}: BudgetMobileProgressProps) {
  const filled = percent === null ? 0 : Math.min(Math.max(percent, 0), 100);

  return (
    <View
      aria-hidden="true"
      style={{
        width: '100%',
        height: 6,
        borderRadius: 999,
        backgroundColor: 'var(--dfmb-track)',
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${filled}%`,
          height: '100%',
          borderRadius: 999,
          backgroundColor: tone,
        }}
      />
    </View>
  );
}
