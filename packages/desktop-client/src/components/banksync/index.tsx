import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { View } from '@actual-app/components/view';
import { tsToRelativeTime } from '@actual-app/core/shared/util';
import type { AccountEntity } from '@actual-app/core/types/models';

import { Card, CardNote } from '#components/kit/Card';
import { BankTile, IconTile } from '#components/kit/IconTile';
import { KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { useAccounts } from '#hooks/useAccounts';
import { useLocale } from '#hooks/useLocale';
import { useNavigate } from '#hooks/useNavigate';
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';

import {
  getGroupedBankSyncEntries,
  getSyncSourceReadable,
  groupBankSyncAccounts,
} from './bankSyncUtils';
import { BuiltInProviders } from './BuiltInProviders';
import { useBuiltInBankSyncProviders } from './useBuiltInBankSyncProviders';

const CONNECT = { glyph: 'plus', color: '#465269' } as const;

/**
 * Bancos: which account each bank fills in, and when it was last read. How to
 * connect one is a page of its own to read, and opens when it is asked for.
 */
export function BankSync() {
  const { t } = useTranslation();
  const { data: accounts = [] } = useAccounts();
  const { isNarrowWidth } = useResponsive();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const locale = useLocale();
  const providers = useBuiltInBankSyncProviders();
  const [isConnecting, setIsConnecting] = useState(false);

  const groups = getGroupedBankSyncEntries(groupBankSyncAccounts(accounts));
  const sourceNames = getSyncSourceReadable(t);

  const open = (account: AccountEntity) => {
    if (!account.account_sync_source) {
      dispatch(
        pushModal({
          modal: {
            name: 'add-account',
            options: { upgradingAccountId: account.id },
          },
        }),
      );
    } else if (isNarrowWidth) {
      void navigate(`/bank-sync/account/${account.id}/edit`);
    } else {
      dispatch(
        pushModal({
          modal: { name: 'synced-account-edit', options: { account } },
        }),
      );
    }
  };

  return (
    <KitPage title={t('Bancos')} place="more">
      {groups.length === 0 && (
        <Card>
          <CardNote>
            <Trans>
              Adicione uma conta para começar a acompanhar o seu dinheiro.
            </Trans>
          </CardNote>
        </Card>
      )}
      {groups.map(([source, group]) => (
        <Card
          key={source}
          title={groups.length > 1 ? sourceNames[source] : undefined}
        >
          {group.map(account => {
            const lastRead =
              account.account_sync_source &&
              tsToRelativeTime(account.last_sync, locale);
            return (
              <View key={account.id} data-testid="bank-sync-account">
                <ListRow
                  leading={<BankTile name={account.name} />}
                  title={account.name}
                  subtitle={
                    account.account_sync_source ? (
                      <span data-vrt-mask>
                        {lastRead
                          ? t('Lida {{when}}', { when: lastRead })
                          : t('Ainda não foi lida')}
                      </span>
                    ) : (
                      t('Não ligada a um banco')
                    )
                  }
                  onPress={() => open(account)}
                />
              </View>
            );
          })}
        </Card>
      ))}
      <Card>
        <ListRow
          leading={<IconTile look={CONNECT} />}
          title={t('Ligar um banco')}
          isExpanded={isConnecting}
          onPress={() => setIsConnecting(!isConnecting)}
        />
        {isConnecting && (
          <View style={{ padding: isNarrowWidth ? '10px 4px' : 12 }}>
            <BuiltInProviders {...providers} />
          </View>
        )}
      </Card>
    </KitPage>
  );
}
