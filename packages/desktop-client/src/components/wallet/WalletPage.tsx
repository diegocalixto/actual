import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { BankTile, IconTile } from '#components/kit/IconTile';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { HeadFigure, IconButton } from '#components/kit/PlaceHead';
import { ReadBanksButton } from '#components/today/ReadBanksButton';
import { useClosedAccounts } from '#hooks/useClosedAccounts';
import { useNavigate } from '#hooks/useNavigate';
import { useWallet } from '#insights/useInsights';
import type { WalletAccount } from '#insights/useInsights';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';

import { AccountRow } from './AccountRow';
import { AccountTile, AddAccountTile } from './AccountTile';

/**
 * Contas: what is in each account, and whether it agrees with the bank. The
 * cards, which are about what there is to pay, have a screen of their own.
 */
export function WalletPage() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const wallet = useWallet();
  const { data: closed = [] } = useClosedAccounts();
  const { accounts, outside, freshness, isLoading } = wallet;

  const addAccount = () =>
    dispatch(pushModal({ modal: { name: 'add-account', options: {} } }));
  const actions = (
    <View style={{ flexDirection: 'row' }}>
      <ReadBanksButton freshness={freshness} isBare={isNarrowWidth} />
      <IconButton
        icon="plus"
        label={t('Lançar à mão')}
        onPress={() => void navigate('/transactions/new')}
      />
    </View>
  );

  return (
    <KitPage
      title={t('Contas')}
      place="accounts"
      head={<HeadFigure value={wallet.inAccounts} />}
      headAside={isNarrowWidth ? undefined : actions}
      actions={actions}
    >
      {!isLoading && (
        <>
          {isNarrowWidth ? (
            <Card>
              {accounts.map(entry => (
                <AccountRow key={entry.account.id} entry={entry} />
              ))}
              <ListRow
                leading={
                  <IconTile look={{ glyph: 'plus', color: '#465269' }} />
                }
                title={t('Adicionar conta')}
                onPress={addAccount}
              />
            </Card>
          ) : (
            <View
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                gap: 18,
              }}
            >
              {accounts.map(entry => (
                <AccountTile key={entry.account.id} entry={entry} />
              ))}
              <AddAccountTile onPress={addAccount} />
            </View>
          )}
          {accounts.length + wallet.cards.length + outside.length === 0 && (
            <CardNote>
              <Trans>
                Adicione uma conta para começar a acompanhar o seu dinheiro.
              </Trans>
            </CardNote>
          )}
          {(outside.length > 0 || closed.length > 0) && (
            <KitColumns
              left={
                outside.length > 0 && (
                  <Card
                    title={t('Fora do dia a dia')}
                    trailing={<Amount value={sumOf(outside)} tone="soft" />}
                  >
                    {outside.map(entry => (
                      <AccountRow key={entry.account.id} entry={entry} />
                    ))}
                  </Card>
                )
              }
              right={
                closed.length > 0 && (
                  <Card title={t('Fechadas')}>
                    {closed.map(account => (
                      <ListRow
                        key={account.id}
                        leading={<BankTile name={account.name} />}
                        title={account.name}
                        onPress={() => void navigate(`/accounts/${account.id}`)}
                      />
                    ))}
                  </Card>
                )
              }
            />
          )}
        </>
      )}
    </KitPage>
  );
}

function sumOf(entries: readonly WalletAccount[]): number | null {
  return entries.some(({ balance }) => balance === null)
    ? null
    : entries.reduce((sum, { balance }) => sum + (balance ?? 0), 0);
}
