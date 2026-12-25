import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { styles } from '@actual-app/components/styles';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import type { TransactionEntity } from '@actual-app/core/types/models';

import { KitButton } from '#components/kit/KitButton';
import { SelectedItemsButton } from '#components/table';
import { SimpleTransactionsTable } from '#components/transactions/SimpleTransactionsTable';
import { SelectedProvider } from '#hooks/useSelected';
import type { useSelected } from '#hooks/useSelected';

type ScheduleTransactionsProps = {
  adding: boolean;
  transactions: TransactionEntity[];
  transactionsMode: 'matched' | 'linked';
  selectedInst: ReturnType<typeof useSelected<TransactionEntity>>;
  onSwitchTransactions: (mode: 'linked' | 'matched') => void;
  onLinkTransactions: (ids: string[]) => Promise<void>;
  onUnlinkTransactions: (ids: string[]) => Promise<void>;
};

/**
 * The transactions that are this schedule's, and those that look like it. One
 * being written has only the second kind, and says nothing when there is none.
 */
export function ScheduleTransactions({
  adding,
  transactions,
  transactionsMode,
  selectedInst,
  onSwitchTransactions,
  onLinkTransactions,
  onUnlinkTransactions,
}: ScheduleTransactionsProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();

  if (adding && transactions.length === 0) {
    return null;
  }

  return (
    <View
      style={{
        flexShrink: 0,
        gap: 8,
        padding: isNarrowWidth ? '10px 20px' : '6px 0 0',
      }}
    >
      <SelectedProvider instance={selectedInst}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            minHeight: 32,
          }}
        >
          {adding ? (
            <Text style={{ fontSize: 14.5, color: 'var(--dfl-text-2)' }}>
              <Trans>Marque os que já são dele</Trans>
            </Text>
          ) : (
            (
              [
                ['linked', t('Ligados')],
                ['matched', t('Parecidos')],
              ] as const
            ).map(([mode, name]) => (
              <KitButton
                key={mode}
                size="small"
                look={transactionsMode === mode ? 'soft' : 'quiet'}
                aria-pressed={transactionsMode === mode}
                onPress={() => onSwitchTransactions(mode)}
              >
                {name}
              </KitButton>
            ))
          )}
          <View style={{ flex: 1 }} />
          {!adding && (
            <SelectedItemsButton
              id="transactions"
              name={count => t('{{count}} transactions', { count })}
              items={
                transactionsMode === 'linked'
                  ? [{ name: 'unlink', text: t('Unlink from schedule') }]
                  : [{ name: 'link', text: t('Link to schedule') }]
              }
              onSelect={(name, ids) => {
                void (name === 'link'
                  ? onLinkTransactions(ids)
                  : onUnlinkTransactions(ids));
              }}
            />
          )}
        </View>
        <SimpleTransactionsTable
          renderEmpty={
            <View
              style={{
                padding: 20,
                textAlign: 'center',
                color: 'var(--dfl-text-2)',
              }}
            >
              {transactionsMode === 'matched'
                ? t('No matching transactions')
                : t('No linked transactions')}
            </View>
          }
          transactions={transactions}
          fields={['date', 'payee', 'amount']}
          style={{
            ...styles.tableContainer,
            height: Math.min(200, 40 + 32 * Math.max(2, transactions.length)),
            borderRadius: 12,
          }}
        />
      </SelectedProvider>
    </View>
  );
}
