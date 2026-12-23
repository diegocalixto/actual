import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { ListRow } from '#components/kit/ListRow';
import { Meter } from '#components/kit/Meter';
import { useNavigate } from '#hooks/useNavigate';
import type { WalletAccount } from '#insights/useInsights';

import { AccountMark } from './AccountMark';
import { WalletStatus } from './WalletStatus';

/** A card: what it owes, by when, and how much of the limit that takes. */
export function CardRow({ entry }: { entry: WalletAccount }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { account, balance, card, check } = entry;
  const inTransit = check?.inTransit ?? 0;

  return (
    <ListRow
      leading={<AccountMark name={account.name} />}
      title={account.name}
      subtitle={<WalletStatus entry={entry} />}
      value={
        <Amount
          value={balance === null ? null : Math.max(0, -balance)}
          style={{ fontSize: 15.5, fontWeight: 600 }}
        />
      }
      note={
        balance !== null && balance > 0 ? (
          <>
            <Amount value={balance} tone="good" /> <Trans>a seu favor</Trans>
          </>
        ) : undefined
      }
      footer={
        (inTransit > 0 || (card?.limitUsed ?? null) !== null) && (
          <View style={{ gap: 7, paddingLeft: 50 }}>
            {inTransit > 0 && (
              <Text style={{ fontSize: 12.5, color: 'var(--dfl-text-2)' }}>
                <Trans>Já conta o pagamento de</Trans>{' '}
                <Amount value={inTransit} tone="soft" />
                {t(', que o banco ainda vai mostrar')}
              </Text>
            )}
            {card?.limit && card.limitUsed !== null ? (
              <>
                <Meter
                  share={card.limitUsed}
                  color={
                    card.limitUsed > 0.8
                      ? 'var(--kit-warn)'
                      : 'var(--dfl-hue-blue)'
                  }
                  height={5}
                />
                <Text style={{ fontSize: 12, color: 'var(--dfl-text-3)' }}>
                  {t('{{percent}}% do limite de', {
                    percent: Math.round(card.limitUsed * 100),
                  })}{' '}
                  <Amount value={card.limit} isShort tone="soft" />
                </Text>
              </>
            ) : null}
          </View>
        )
      }
      onPress={() => void navigate(`/accounts/${account.id}`)}
    />
  );
}
