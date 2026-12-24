import React from 'react';
import type { ReactNode } from 'react';

import { View } from '@actual-app/components/view';

import { budgetLayout } from './BudgetMobileStyle';

/** A group and its categories: the ground is the frame, as on every list. */
export function BudgetMobileGroupCard({ children }: { children: ReactNode }) {
  return (
    <View style={{ marginBottom: budgetLayout.stackGap }}>{children}</View>
  );
}
