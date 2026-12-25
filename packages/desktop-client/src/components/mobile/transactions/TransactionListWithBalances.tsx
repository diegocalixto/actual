import React from 'react';
import type { ReactNode } from 'react';

import { View } from '@actual-app/components/view';
import type { IntegerAmount } from '@actual-app/core/shared/util';
import type { TransactionEntity } from '@actual-app/core/types/models';

import { KIT_CLASS } from '#components/kit/KitStyle';
import { PullToRefresh } from '#components/mobile/PullToRefresh';
import { DisplayPayeeProvider } from '#hooks/useDisplayPayee';
import { SelectedProvider, useSelected } from '#hooks/useSelected';

import { ListHead } from './ListHead';
import type {
  BalanceBinding,
  ClearedBinding,
  UnclearedBinding,
} from './ListHead';
import { TransactionList } from './TransactionList';

type TransactionListWithBalancesProps = {
  isLoading: boolean;
  transactions: readonly TransactionEntity[];
  /** See `ListHead`. */
  balance?: BalanceBinding;
  balanceCleared?: ClearedBinding;
  balanceUncleared?: UnclearedBinding;
  isOwed?: boolean;
  chips?: ReactNode;
  /** Between the figure and the lines: what is being done to them. */
  banner?: ReactNode;
  showRunningBalances?: boolean;
  runningBalances?: Map<TransactionEntity['id'], IntegerAmount>;
  /** See `TransactionListItem`. */
  showCategory?: boolean;
  searchPlaceholder: string;
  onSearch: (searchText: string) => void;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  onOpenTransaction: (transaction: TransactionEntity) => void;
  onRefresh?: () => void;
  showMakeTransfer?: boolean;
  isReconciling?: boolean;
  onToggleTransactionCleared?: (transaction: TransactionEntity) => void;
};

export function TransactionListWithBalances({
  isLoading,
  transactions,
  balance,
  balanceCleared,
  balanceUncleared,
  isOwed,
  chips,
  banner,
  showRunningBalances,
  runningBalances,
  showCategory,
  searchPlaceholder,
  onSearch,
  isLoadingMore,
  onLoadMore,
  onOpenTransaction,
  onRefresh,
  showMakeTransfer = false,
  isReconciling = false,
  onToggleTransactionCleared,
}: TransactionListWithBalancesProps) {
  const selectedInst = useSelected('transactions', [...transactions], []);

  return (
    <DisplayPayeeProvider transactions={transactions}>
      <SelectedProvider instance={selectedInst}>
        <View className={KIT_CLASS} style={{ flexShrink: 0 }}>
          <ListHead
            balance={balance}
            cleared={
              balanceCleared && balanceUncleared
                ? { cleared: balanceCleared, uncleared: balanceUncleared }
                : undefined
            }
            alwaysShowCleared={isReconciling}
            isOwed={isOwed}
            chips={chips}
            searchLabel={searchPlaceholder}
            onSearch={onSearch}
          />
          {banner}
        </View>
        <PullToRefresh
          isPullable={!isLoading && !!onRefresh}
          onRefresh={async () => onRefresh?.()}
          style={{
            '& .ptr__children': {
              display: 'flex',
            },
          }}
        >
          <TransactionList
            isLoading={isLoading}
            transactions={transactions}
            showRunningBalances={showRunningBalances}
            runningBalances={runningBalances}
            showCategory={showCategory}
            isLoadingMore={isLoadingMore}
            onLoadMore={onLoadMore}
            onOpenTransaction={onOpenTransaction}
            showMakeTransfer={showMakeTransfer}
            isReconciling={isReconciling}
            onToggleTransactionCleared={onToggleTransactionCleared}
          />
        </PullToRefresh>
      </SelectedProvider>
    </DisplayPayeeProvider>
  );
}
