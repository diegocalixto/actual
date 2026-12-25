import React from 'react';
import type { ReactNode } from 'react';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { IconTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import type { Look } from '#components/kit/looks';

/** `watch` is something waiting; `critical`, money spent past its plan. */
const TONES: Record<'watch' | 'critical', Look> = {
  watch: { glyph: 'question', color: '#a8620e' },
  critical: { glyph: 'alert', color: '#c93a3a' },
};

type BudgetMobileAlertProps = {
  tone: keyof typeof TONES;
  title: ReactNode;
  /** The amount behind the headline. */
  detail?: ReactNode;
  action: { label: ReactNode; ariaLabel: string; onPress: () => void };
};

/** Something the budget needs a decision about, and the way to take it. */
export function BudgetMobileAlert({
  tone,
  title,
  detail,
  action,
}: BudgetMobileAlertProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: '12px 14px',
        borderRadius: 20,
        backgroundColor: 'var(--dfl-surface-raised)',
      }}
    >
      <IconTile look={TONES[tone]} size={42} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>
          {title}
        </Text>
        {detail}
      </View>
      <KitButton aria-label={action.ariaLabel} onPress={action.onPress}>
        {action.label}
      </KitButton>
    </View>
  );
}
