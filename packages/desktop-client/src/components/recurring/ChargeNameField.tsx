import React from 'react';
import { useTranslation } from 'react-i18next';

import { Input } from '@actual-app/components/input';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import { chargeKey, noteId } from '@actual-app/core/shared/autopilot/journal';

import type { RecurringCharge } from '#insights/recurring';

/**
 * A name for a charge that does not say what it is for: every service bought
 * through a phone's store arrives under the store's own name.
 */
export function ChargeNameField({ charge }: { charge: RecurringCharge }) {
  const { t } = useTranslation();
  const label = t('Dar um nome a esta cobrança');
  const current = charge.billedBy === null ? '' : (charge.name ?? '');

  async function save(name: string) {
    if (name.trim() === current) {
      return;
    }
    // The charges that carried the old name must not bring it back.
    const keys = new Set(
      charge.charges.map(({ amount }) => chargeKey(charge.payee, amount)),
    );
    const [latest] = keys;
    for (const key of keys) {
      if (key === latest || current !== '') {
        await send('notes-save', {
          id: noteId.name(key),
          note: key === latest ? name.trim() : '',
        });
      }
    }
  }

  return (
    <View
      style={{
        flexShrink: 0,
        padding: '10px 16px 12px 30px',
        borderTop: '1px solid var(--dfl-line)',
        backgroundColor: 'rgba(3, 6, 11, 0.45)',
      }}
    >
      <Input
        aria-label={label}
        placeholder={label}
        defaultValue={current}
        onUpdate={name => void save(name)}
        style={{
          width: '100%',
          padding: '9px 12px',
          // Under 16px, Safari zooms the page into the field.
          fontSize: 16,
          borderRadius: 10,
          border: '1px solid var(--dfl-line)',
          color: 'var(--dfl-text)',
          backgroundColor: 'rgba(150, 180, 215, 0.06)',
        }}
      />
    </View>
  );
}
