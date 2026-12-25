import React from 'react';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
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
 *
 * On a phone it is also where one sees that the server is away, and that these
 * are the last figures that arrived. The desktop has a mark for that already,
 * in its header.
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
  const { isNarrowWidth } = useResponsive();
  const syncAndDownload = useSyncAndDownloadMutation();
  const isReading = useSelector(
    state => state.account.accountsSyncing.length > 0,
  );
  const isServerAway = useSelector(state => state.app.isServerAway);
  const isAway = isServerAway && isNarrowWidth;
  const { linked, latestSync, failed, stale } = freshness;
  if (linked.length === 0 && !isAway) {
    return null;
  }

  const day = latestSync === null ? null : dayOfInstant(latestSync);
  const when =
    latestSync === null || day === null
      ? null
      : day === monthUtils.currentDay()
        ? formatTime(latestSync)
        : formatDay(day);
  const isGood =
    !isAway && failed.length === 0 && stale.length === 0 && when !== null;
  const isBusy = isReading || syncAndDownload.isPending;

  function label(): string {
    if (isBusy) {
      return t('Lendo os bancos…');
    }
    if (isAway) {
      return t('Sem contato com o computador. Tentar de novo');
    }
    if (when === null) {
      return t('Ler os bancos');
    }
    return failed.length > 0
      ? t('Ler os bancos: {{account}} não atualizou', {
          account: failed[0].name,
        })
      : t('Ler os bancos: lidos por último {{when}}', { when });
  }

  return (
    <View style={{ color: isGood ? 'inherit' : '#ffc866' }}>
      <IconButton
        icon={isAway && !isBusy ? 'cloudOff' : 'refresh'}
        label={label()}
        text={isBare ? undefined : (when ?? undefined)}
        isBusy={isBusy}
        isDisabled={isBusy}
        onPress={() => syncAndDownload.mutate({})}
      />
    </View>
  );
}
