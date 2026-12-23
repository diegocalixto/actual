import React from 'react';
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';

import type { SyncFreshness } from '#accounts/bankData';
import { dayOfInstant, formatNearDay, formatTime } from '#insights/format';

/** Whether the figures on screen are today's, in one line. */
export function FreshnessLine({ freshness }: { freshness: SyncFreshness }) {
  const { t } = useTranslation();
  const { linked, latestSync, failed, stale } = freshness;
  if (linked.length === 0) {
    return null;
  }

  const when =
    latestSync === null
      ? null
      : t('{{day}} às {{time}}', {
          day: formatNearDay(
            dayOfInstant(latestSync),
            monthUtils.currentDay(),
            {
              today: t('hoje'),
              yesterday: t('ontem'),
              tomorrow: t('amanhã'),
            },
          ),
          time: formatTime(latestSync),
        });
  const isGood = failed.length === 0 && stale.length === 0 && when !== null;
  const text =
    when === null
      ? t('Os bancos ainda não foram lidos')
      : failed.length > 0
        ? t('{{account}} não atualizou; o resto foi lido {{when}}', {
            account: failed[0].name,
            when,
          })
        : t('Bancos lidos {{when}}', { when });

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <View
        aria-hidden="true"
        style={{
          width: 7,
          height: 7,
          flexShrink: 0,
          borderRadius: 999,
          backgroundColor: isGood ? 'var(--dfl-positive)' : 'var(--kit-warn)',
        }}
      />
      <Text
        style={{
          fontSize: 12.5,
          color: isGood ? '#93a1b6' : 'var(--kit-warn)',
        }}
      >
        {text}
      </Text>
    </View>
  );
}
