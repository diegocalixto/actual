import React from 'react';
import { useTranslation } from 'react-i18next';

import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';

import type { SyncFreshness } from '#accounts/bankData';
import { useSyncAndDownloadMutation } from '#accounts/mutations';
import { IconButton } from '#components/kit/PlaceHead';
import { dayOfInstant, formatDay, formatTime } from '#insights/format';
import { useSelector } from '#redux';

/**
 * When the banks were last read, and the way to read them again. Amber once
 * the figures on screen are not today's, or a bank did not answer.
 */
export function ReadBanksButton({
  freshness,
  isBare = false,
}: {
  freshness: SyncFreshness;
  /** The mark alone, where the time is already on screen. */
  isBare?: boolean;
}) {
  const { t } = useTranslation();
  const syncAndDownload = useSyncAndDownloadMutation();
  const isReading = useSelector(
    state => state.account.accountsSyncing.length > 0,
  );
  const { linked, latestSync, failed, stale } = freshness;
  if (linked.length === 0) {
    return null;
  }

  const day = latestSync === null ? null : dayOfInstant(latestSync);
  const when =
    latestSync === null || day === null
      ? null
      : day === monthUtils.currentDay()
        ? formatTime(latestSync)
        : formatDay(day);
  const isGood = failed.length === 0 && stale.length === 0 && when !== null;
  const isBusy = isReading || syncAndDownload.isPending;

  return (
    <View style={{ color: isGood ? 'inherit' : '#ffc866' }}>
      <IconButton
        icon="refresh"
        label={
          isBusy
            ? t('Lendo os bancos…')
            : when === null
              ? t('Ler os bancos')
              : failed.length > 0
                ? t('Ler os bancos: {{account}} não atualizou', {
                    account: failed[0].name,
                  })
                : t('Ler os bancos: lidos por último {{when}}', { when })
        }
        text={isBare ? undefined : (when ?? undefined)}
        isBusy={isBusy}
        isDisabled={isBusy}
        onPress={() => syncAndDownload.mutate({})}
      />
    </View>
  );
}
