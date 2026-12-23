import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import {
  SvgAdd,
  SvgCreditCard,
  SvgRefresh,
  SvgViewList,
} from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { useSyncAndDownloadMutation } from '#accounts/mutations';
import { Amount } from '#components/kit/Amount';
import { Card, CardBody, CardNote } from '#components/kit/Card';
import { IconTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { FreshnessLine } from '#components/today/FreshnessLine';
import { useClosedAccounts } from '#hooks/useClosedAccounts';
import { useNavigate } from '#hooks/useNavigate';
import { useWallet } from '#insights/useInsights';
import type { WalletAccount } from '#insights/useInsights';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch, useSelector } from '#redux';

import { AccountRow } from './AccountRow';
import { CardRow } from './CardRow';

/**
 * Contas: what is in each account, what each card owes, and whether it agrees
 * with the bank. Accounts and cards are two lists because they answer two
 * questions — what there is and what there is to pay.
 */
export function WalletPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const wallet = useWallet();
  const { data: closed = [] } = useClosedAccounts();
  const syncAndDownload = useSyncAndDownloadMutation();
  const isSyncing = useSelector(
    state => state.account.accountsSyncing.length > 0,
  );
  const { accounts, cards, outside, freshness, isLoading } = wallet;
  const hasAccounts = accounts.length + cards.length + outside.length > 0;

  return (
    <KitPage
      title={t('Contas')}
      subtitle={<FreshnessLine freshness={freshness} />}
      actions={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {freshness.linked.length > 0 && (
            <KitButton
              size="small"
              isDisabled={isSyncing || syncAndDownload.isPending}
              onPress={() => syncAndDownload.mutate({})}
            >
              <SvgRefresh width={13} height={13} />
              {isSyncing || syncAndDownload.isPending
                ? t('Lendo os bancos…')
                : t('Ler os bancos')}
            </KitButton>
          )}
          <KitButton
            size="small"
            onPress={() => void navigate('/transactions/new')}
          >
            <SvgAdd width={12} height={12} />
            <Trans>Lançar à mão</Trans>
          </KitButton>
        </View>
      }
    >
      {!isLoading && (
        <KitColumns
          left={
            <>
              <Card>
                <CardBody style={{ padding: 16, gap: 10 }}>
                  <View style={{ gap: 4 }}>
                    <Text
                      style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}
                    >
                      <Trans>Tudo somado, já sem os cartões</Trans>
                    </Text>
                    <Amount
                      value={wallet.total}
                      tone={(wallet.total ?? 0) < 0 ? 'bad' : 'plain'}
                      style={{
                        fontSize: 32,
                        fontWeight: 700,
                        letterSpacing: -0.9,
                        lineHeight: 1.15,
                      }}
                    />
                  </View>
                </CardBody>
              </Card>
              {accounts.length > 0 && (
                <Card
                  title={t('Contas')}
                  trailing={<Total value={wallet.inAccounts} />}
                >
                  {accounts.map(entry => (
                    <AccountRow key={entry.account.id} entry={entry} />
                  ))}
                </Card>
              )}
              {!hasAccounts && (
                <Card title={t('Nenhuma conta ainda')}>
                  <CardNote>
                    <Trans>
                      Adicione uma conta para começar a acompanhar o seu
                      dinheiro.
                    </Trans>
                  </CardNote>
                </Card>
              )}
            </>
          }
          right={
            <>
              {cards.length > 0 && (
                <Card
                  title={t('Cartões')}
                  trailing={<Total value={wallet.owed} />}
                >
                  {cards.map(entry => (
                    <CardRow key={entry.account.id} entry={entry} />
                  ))}
                </Card>
              )}
              {outside.length > 0 && (
                <Card
                  title={t('Fora das contas do dia a dia')}
                  trailing={<Total value={sumOf(outside)} />}
                >
                  {outside.map(entry => (
                    <AccountRow key={entry.account.id} entry={entry} />
                  ))}
                </Card>
              )}
              <Card>
                <ListRow
                  leading={<IconTile Icon={SvgViewList} />}
                  title={t('Todos os lançamentos')}
                  onPress={() => void navigate('/accounts/all')}
                />
                <ListRow
                  leading={<IconTile Icon={SvgCreditCard} />}
                  title={t('Adicionar conta')}
                  onPress={() =>
                    dispatch(
                      pushModal({
                        modal: { name: 'add-account', options: {} },
                      }),
                    )
                  }
                />
                {closed.map(account => (
                  <ListRow
                    key={account.id}
                    leading={<IconTile Icon={SvgViewList} />}
                    title={account.name}
                    subtitle={<Trans>Conta fechada</Trans>}
                    onPress={() => void navigate(`/accounts/${account.id}`)}
                  />
                ))}
              </Card>
            </>
          }
        />
      )}
    </KitPage>
  );
}

function sumOf(entries: readonly WalletAccount[]): number | null {
  return entries.some(({ balance }) => balance === null)
    ? null
    : entries.reduce((sum, { balance }) => sum + (balance ?? 0), 0);
}

function Total({ value }: { value: number | null }) {
  return (
    <Amount
      value={value}
      tone="soft"
      style={{ fontSize: 14, fontWeight: 600 }}
    />
  );
}
