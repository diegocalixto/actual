import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { IconTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import type { Look } from '#components/kit/looks';
import { formatMonth } from '#insights/format';

const ENVELOPE: Look = { glyph: 'envelope', color: '#23925a' };

/**
 * A month without a plan, said calmly.
 *
 * Every category of such a month is "over budget" by all it spent, and a list
 * of them is a page of zeros. It is no alarm: nobody set a limit. This says
 * so, and offers the shortest way to have limits worth keeping — what the last
 * three months really came to — or the list, for who would rather write them.
 */
export function PlanNudge({
  month,
  onUseAverage,
  onPlanByHand,
}: {
  month: string;
  onUseAverage: () => void;
  /** Left out once the list is there to be written in. */
  onPlanByHand?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View
      style={{
        flexShrink: 0,
        alignItems: 'center',
        gap: 18,
        padding: '30px 12px 26px',
        textAlign: 'center',
      }}
    >
      <IconTile look={ENVELOPE} size={78} />
      <View style={{ alignItems: 'center', gap: 7 }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 650 }}>
          {t('Nada planejado em {{month}}', { month: formatMonth(month) })}
        </h2>
        <Text
          style={{
            maxWidth: 330,
            fontSize: 14.5,
            lineHeight: 1.45,
            color: 'var(--dfl-text-2)',
          }}
        >
          <Trans>
            Não precisa: Gastos já compara cada categoria com o seu normal.
          </Trans>
        </Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <KitButton look="solid" onPress={onUseAverage}>
          <Trans>Usar a média de 3 meses</Trans>
        </KitButton>
        {onPlanByHand && (
          <KitButton onPress={onPlanByHand}>
            <Trans>Planejar à mão</Trans>
          </KitButton>
        )}
      </View>
    </View>
  );
}
