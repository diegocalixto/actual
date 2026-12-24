import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Select } from '@actual-app/components/select';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { formButtonStyle } from '#components/kit/FormLine';
import { KitButton } from '#components/kit/KitButton';

import type { TransactionDirection } from './EditSyncAccount';
import type { useBankSyncAccountSettings } from './useBankSyncAccountSettings';

/**
 * Which of the bank's fields each of ours is read from, with what it brought
 * the last time: the name of a bank's field says little by itself.
 */
export function FieldMapping({
  settings: {
    transactionDirection,
    setTransactionDirection,
    fields,
    mappings,
    setMapping,
  },
}: {
  settings: ReturnType<typeof useBankSyncAccountSettings>;
}) {
  const { t } = useTranslation();
  const mapping = mappings.get(transactionDirection);
  const directions: Array<[TransactionDirection, string]> = [
    ['payment', t('Payment')],
    ['deposit', t('Deposit')],
  ];
  const names = { date: t('Date'), payee: t('Payee'), notes: t('Notes') };

  return (
    <View style={{ gap: 14 }}>
      <View
        role="group"
        aria-label={t('Transaction direction')}
        style={{ flexDirection: 'row', gap: 6 }}
      >
        {directions.map(([direction, name]) => (
          <KitButton
            key={direction}
            size="small"
            look={direction === transactionDirection ? 'soft' : 'quiet'}
            aria-pressed={direction === transactionDirection}
            onPress={() => setTransactionDirection(direction)}
          >
            {name}
          </KitButton>
        ))}
      </View>
      {fields.length === 0 && (
        <Text style={{ fontSize: 14.5, color: 'var(--dfl-text-2)' }}>
          <Trans>Aparece depois da primeira leitura do banco.</Trans>
        </Text>
      )}
      {fields.map(({ actualField, syncFields }) => {
        const chosen = mapping?.get(actualField);
        const example = syncFields.find(({ field }) => field === chosen);
        return (
          <View key={actualField} style={{ gap: 5 }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <label
                htmlFor={`mapping-${actualField}`}
                style={{ width: 92, fontSize: 15, fontWeight: 600 }}
              >
                {names[actualField]}
              </label>
              <Select
                id={`mapping-${actualField}`}
                aria-label={t('Synced field to map to {{field}}', {
                  field: names[actualField],
                })}
                options={syncFields.map(({ field }) => [field, field])}
                value={chosen}
                style={{ ...formButtonStyle, flex: 1, minWidth: 0 }}
                onChange={value => value && setMapping(actualField, value)}
              />
            </View>
            {example && (
              <Text
                style={{
                  paddingLeft: 104,
                  fontSize: 13.5,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: 'var(--dfl-text-2)',
                }}
              >
                {example.example}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}
