import React from 'react';

import { Amount } from '#components/kit/Amount';
import { ListRow } from '#components/kit/ListRow';
import { useNavigate } from '#hooks/useNavigate';
import type { WalletAccount } from '#insights/useInsights';

import { AccountMark } from './AccountMark';
import { BankCheck } from './BankCheck';

export function AccountRow({ entry }: { entry: WalletAccount }) {
  const navigate = useNavigate();
  const { account, balance, check, isCard } = entry;
  return (
    <ListRow
      leading={<AccountMark name={account.name} />}
      title={account.name}
      subtitle={<BankCheck check={check} isCard={isCard} />}
      value={
        <Amount
          value={balance}
          tone={(balance ?? 0) < 0 ? 'bad' : 'plain'}
          style={{ fontSize: 15.5, fontWeight: 600 }}
        />
      }
      onPress={() => void navigate(`/accounts/${account.id}`)}
    />
  );
}
