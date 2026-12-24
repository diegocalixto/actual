import React from 'react';
import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { BankTile, IconTile } from '#components/kit/IconTile';
import { LineIcon } from '#components/kit/LineIcon';
import { HeadFigure } from '#components/kit/PlaceHead';
import { useNavigate } from '#hooks/useNavigate';
import type { WalletAccount } from '#insights/useInsights';

import { useBankCheck } from './useBankCheck';

const tileClass = css({
  display: 'block',
  width: '100%',
  padding: '20px 22px',
  border: 0,
  borderRadius: 24,
  textAlign: 'left',
  whiteSpace: 'normal',
  color: 'var(--dfl-text)',
  backgroundColor: 'var(--dfl-surface-raised)',
  transition: 'transform .14s cubic-bezier(.2, 0, 0, 1), background-color .14s',
  '&[data-hovered]': { color: 'var(--dfl-text)', backgroundColor: '#162131' },
  '&[data-pressed]': { color: 'var(--dfl-text)', transform: 'scale(.98)' },
});

/** An account on the desktop, where there is room to give each its own card. */
export function AccountTile({ entry }: { entry: WalletAccount }) {
  const navigate = useNavigate();
  const { account, balance, check, isCard } = entry;
  const bank = useBankCheck(check, isCard);

  return (
    <Button
      variant="bare"
      onPress={() => void navigate(`/accounts/${account.id}`)}
      className={tileClass}
    >
      <View style={{ gap: 16 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
          }}
        >
          <BankTile name={account.name} size={58} />
          {bank?.agrees && (
            <View
              role="img"
              aria-label={bank.text}
              style={{ color: 'var(--dfl-positive)' }}
            >
              <LineIcon name="check" size={22} weight={3} />
            </View>
          )}
        </View>
        <View style={{ gap: 5, containerType: 'inline-size' }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: 'var(--dfl-text-2)',
            }}
          >
            {account.name}
          </Text>
          <HeadFigure
            value={balance}
            size={28}
            color={(balance ?? 0) < 0 ? 'var(--dfl-negative)' : undefined}
          />
          {bank && !bank.agrees && (
            <Text
              style={{
                fontSize: 13.5,
                color: bank.isWarning ? 'var(--kit-warn)' : 'var(--dfl-text-2)',
              }}
            >
              {bank.text}
            </Text>
          )}
        </View>
      </View>
    </Button>
  );
}

/** The one after the last: the way to have another. */
export function AddAccountTile({ onPress }: { onPress: () => void }) {
  return (
    <Button variant="bare" onPress={onPress} className={tileClass}>
      <View
        style={{ minHeight: 130, justifyContent: 'space-between', gap: 16 }}
      >
        <IconTile look={{ glyph: 'plus', color: '#465269' }} size={58} />
        <Text
          style={{ fontSize: 15, fontWeight: 600, color: 'var(--dfl-text-2)' }}
        >
          <Trans>Adicionar conta</Trans>
        </Text>
      </View>
    </Button>
  );
}
