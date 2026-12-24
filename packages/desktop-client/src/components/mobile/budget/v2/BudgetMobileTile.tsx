import React from 'react';

import { SvgCalendar3 } from '@actual-app/components/icons/v2';
import { View } from '@actual-app/components/view';
import type { CategoryEntity } from '@actual-app/core/types/models';

import { CategoryTile } from '#components/kit/IconTile';

/**
 * A category's drawing, and a small mark at its corner when a schedule is
 * still to come this month: coral once it is missed, amber on the day.
 */
export function BudgetMobileTile({
  category: { id, name },
  scheduleStatus,
}: {
  category: CategoryEntity;
  scheduleStatus?: string;
}) {
  return (
    <View style={{ position: 'relative', flexShrink: 0 }}>
      <CategoryTile id={id} name={name} size={46} />
      {scheduleStatus && (
        <View
          style={{
            position: 'absolute',
            top: -5,
            right: -5,
            padding: 4,
            borderRadius: 999,
            backgroundColor: 'var(--dfl-surface-raised)',
            color:
              scheduleStatus === 'missed'
                ? 'var(--dfl-negative)'
                : scheduleStatus === 'due'
                  ? 'var(--dfmb-watch)'
                  : 'var(--dfl-blue)',
          }}
        >
          <SvgCalendar3 aria-hidden="true" width={11} height={11} />
        </View>
      )}
    </View>
  );
}
