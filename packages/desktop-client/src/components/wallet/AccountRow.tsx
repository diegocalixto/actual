import React from 'react';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { BankTile } from '#components/kit/IconTile';
import { LineIcon } from '#components/kit/LineIcon';
import { ListRow } from '#components/kit/ListRow';
import { useNavigate } from '#hooks/useNavigate';
import type { WalletAccount } from '#insights/useInsights';

import { useBankCheck } from './useBankCheck';

/**
 * An account: its bank, its name and what is in it. That it adds up to what
 * the bank says is a tick beside the name; that it does not is written out.
 */
export function AccountRow({ entry }: { entry: WalletAccount }) {
  const navigate = useNavigate();
  const { account, balance, check, isCard } = entry;
  const bank = useBankCheck(check, isCard);

  return (
    <ListRow
      leading={<BankTile name={account.name} />}
      title={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text
            style={{
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {account.name}
          </Text>
          {bank?.agrees && (
            <View
              role="img"
              aria-label={bank.text}
              style={{ flexShrink: 0, color: 'var(--dfl-positive)' }}
            >
              <LineIcon name="check" size={17} weight={3} />
            </View>
          )}
        </View>
      }
      subtitle={
        bank && !bank.agrees ? (
          <Text
            style={{ color: bank.isWarning ? 'var(--kit-warn)' : undefined }}
          >
            {bank.text}
          </Text>
        ) : undefined
      }
      value={
        <Amount
          value={balance}
          isBare
          tone={(balance ?? 0) < 0 ? 'bad' : 'plain'}
        />
      }
      onPress={() => void navigate(`/accounts/${account.id}`)}
    />
  );
}
