import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { formatMonth } from '#insights/format';

/**
 * A month without a plan, said calmly.
 *
 * Every category of such a month is "over budget" by all it spent, and the
 * page used to open on that alarm. It is not one: nobody set a limit. This
 * says so, and offers the shortest way to have limits worth keeping — what the
 * last three months really came to.
 */
export function PlanNudge({
  month,
  onUseAverage,
}: {
  month: string;
  onUseAverage: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View
      style={{
        flexShrink: 0,
        gap: 12,
        padding: '18px 18px 20px',
        borderRadius: 18,
        border: '1px solid var(--dfl-line)',
        backgroundColor: 'var(--dfl-surface)',
      }}
    >
      <View style={{ gap: 6 }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 650 }}>
          {t('Nada planejado em {{month}}', { month: formatMonth(month) })}
        </h2>
        <Text
          style={{
            maxWidth: 620,
            fontSize: 13.5,
            lineHeight: 1.5,
            color: 'var(--dfl-text-2)',
          }}
        >
          <Trans>
            Não precisa: em Gastos, cada categoria já é comparada com o seu
            normal. Se quiser limites, comece pela média dos últimos 3 meses e
            ajuste o que discordar.
          </Trans>
        </Text>
      </View>
      <Button
        variant="bare"
        onPress={onUseAverage}
        className={css({
          alignSelf: 'flex-start',
          minHeight: 42,
          padding: '0 18px',
          borderRadius: 999,
          fontSize: 14.5,
          fontWeight: 600,
          color: '#ffffff',
          backgroundColor: '#6a45e8',
          '&[data-hovered]': { color: '#ffffff', backgroundColor: '#7a56f2' },
          '&[data-pressed]': { opacity: 0.8 },
        })}
      >
        <Trans>Planejar pela média</Trans>
      </Button>
    </View>
  );
}
