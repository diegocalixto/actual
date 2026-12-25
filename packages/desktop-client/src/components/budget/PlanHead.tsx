import React from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { HeadFigure } from '#components/kit/PlaceHead';

type PlanHeadProps = {
  /** All of them integer minor units, and `null` while their cells load. */
  spent: number | null;
  planned: number | null;
  /**
   * Income not yet given an envelope, added up month after month: a figure to
   * plan with and not what is in the bank, which is why it is never the big
   * one. `null` on a tracking budget, which has no envelopes to fill.
   */
  toPlan: number | null;
  /** What came in less what left, for a budget without envelopes. */
  left: number | null;
};

/** The month's plan on a colour: what was spent, and how much of it that is. */
export function PlanHead({ spent, planned, toPlan, left }: PlanHeadProps) {
  const { t } = useTranslation();
  const percent =
    spent === null || !planned || planned < 0
      ? 0
      : Math.round((spent / planned) * 100);

  return (
    <View data-testid="plan-head" style={{ gap: 14, maxWidth: 460 }}>
      <HeadFigure value={spent} />
      <View style={{ gap: 8 }}>
        <View
          aria-hidden="true"
          style={{
            height: 7,
            overflow: 'hidden',
            borderRadius: 999,
            backgroundColor: 'rgba(255, 255, 255, 0.22)',
          }}
        >
          <View
            style={{
              width: `${Math.min(100, Math.max(0, percent))}%`,
              height: '100%',
              borderRadius: 999,
              backgroundColor: percent > 100 ? '#ffd166' : '#ffffff',
            }}
          />
        </View>
        <Line label={t('{{percent}}% do planejado', { percent })}>
          <Amount value={planned} style={LINE_FIGURE} />
        </Line>
        {toPlan !== null ? (
          <Line label={toPlan < 0 ? t('Planejado a mais') : t('A planejar')}>
            <Amount value={toPlan} style={LINE_FIGURE} />
          </Line>
        ) : (
          <Line label={(left ?? 0) < 0 ? t('Faltou') : t('Sobrou')}>
            <Amount value={left} style={LINE_FIGURE} />
          </Line>
        )}
      </View>
    </View>
  );
}

const LINE_FIGURE = { color: 'inherit', fontWeight: 650 } as const;

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        fontSize: 14.5,
        fontWeight: 550,
      }}
    >
      <Text style={{ opacity: 0.88 }}>{label}</Text>
      {children}
    </View>
  );
}
