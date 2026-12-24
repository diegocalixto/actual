import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';

import { CardNote } from '#components/kit/Card';
import { KitPage } from '#components/kit/KitPage';
import { HeadFigure } from '#components/kit/PlaceHead';
import { ReadBanksButton } from '#components/today/ReadBanksButton';
import { useWallet } from '#insights/useInsights';

import { CardFace } from './CardFace';

/** Cartões: what there is to pay, on each card and altogether. */
export function CardsPage() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const { cards, owed, freshness, isLoading } = useWallet();
  const today = monthUtils.currentDay();

  return (
    <KitPage
      title={t('Cartões')}
      place="cards"
      head={<HeadFigure value={owed} />}
      headAside={
        isNarrowWidth ? undefined : <ReadBanksButton freshness={freshness} />
      }
      actions={<ReadBanksButton freshness={freshness} isBare />}
    >
      {!isLoading && (
        <View
          style={{
            display: 'grid',
            gridTemplateColumns: isNarrowWidth
              ? 'minmax(0, 1fr)'
              : 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: isNarrowWidth ? 14 : 20,
          }}
        >
          {cards.map(entry => (
            <CardFace key={entry.account.id} entry={entry} today={today} />
          ))}
        </View>
      )}
      {!isLoading && cards.length === 0 && (
        <CardNote>
          <Trans>
            Um cartão ligado ao banco aparece aqui, com a fatura e o limite.
          </Trans>
        </CardNote>
      )}
    </KitPage>
  );
}
