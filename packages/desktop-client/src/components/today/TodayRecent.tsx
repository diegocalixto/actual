import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { CategoryTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import { ListRow } from '#components/kit/ListRow';
import { useNavigate } from '#hooks/useNavigate';
import { useOpenEntry } from '#hooks/useOpenEntry';
import type { Entry } from '#insights/entries';
import { formatNearDay } from '#insights/format';

type TodayRecentProps = {
  entries: readonly Entry[];
  today: string;
  nameOf: (categoryId: string) => string | null;
  accountName: (accountId: string) => string;
};

const SHOWN = 5;
/** Cents of yield land every other day and say nothing. */
const SMALLEST = 100;

export function TodayRecent({
  entries,
  today,
  nameOf,
  accountName,
}: TodayRecentProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const openEntry = useOpenEntry();
  const recent = entries
    .filter(({ amount }) => Math.abs(amount) >= SMALLEST)
    .slice(0, SHOWN);

  return (
    <Card
      title={t('Últimos lançamentos')}
      trailing={
        <KitButton
          look="link"
          size="small"
          onPress={() => void navigate('/accounts/all')}
        >
          <Trans>Ver todos</Trans>
        </KitButton>
      }
    >
      {recent.length === 0 && (
        <CardNote>
          <Trans>Os lançamentos dos bancos aparecem aqui.</Trans>
        </CardNote>
      )}
      {recent.map(entry => {
        const category = entry.category ? nameOf(entry.category) : null;
        return (
          <ListRow
            key={entry.id}
            leading={<CategoryTile id={entry.category} name={category} />}
            title={entry.payeeName ?? t('Sem nome')}
            subtitle={category ?? t('Sem categoria')}
            value={
              <Amount
                value={entry.amount}
                tone={entry.amount > 0 ? 'good' : 'plain'}
                isSigned
                style={{ fontSize: 15, fontWeight: 600 }}
              />
            }
            note={formatNearDay(entry.date, today, {
              today: t('hoje'),
              yesterday: t('ontem'),
              tomorrow: t('amanhã'),
            })}
            aria-label={t('Abrir {{name}}, {{account}}', {
              name: entry.payeeName ?? t('lançamento'),
              account: accountName(entry.account),
            })}
            onPress={() => openEntry(entry)}
          />
        );
      })}
    </Card>
  );
}
