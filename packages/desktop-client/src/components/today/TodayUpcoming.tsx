import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { DueDay } from '#components/kit/DueDay';
import { BankTile, IconTile } from '#components/kit/IconTile';
import { ListRow } from '#components/kit/ListRow';
import { lookForMerchant } from '#components/kit/looks';
import { useNavigate } from '#hooks/useNavigate';
import type { Upcoming } from '#insights/recurring';
import type { WalletAccount } from '#insights/useInsights';

type TodayUpcomingProps = {
  upcoming: Upcoming[];
  cards: WalletAccount[];
  today: string;
  nameOf: (categoryId: string) => string | null;
};

const SHOWN = 6;

/** What is about to be charged: the cards' bills and what repeats. */
export function TodayUpcoming({
  upcoming,
  cards,
  today,
  nameOf,
}: TodayUpcomingProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const bills = cards.flatMap(({ account, card }) =>
    card && card.owed > 0 && card.dueDate !== null
      ? [
          {
            id: account.id,
            date: card.dueDate,
            title: account.name,
            amount: card.unpaid > 0 ? card.unpaid : card.owed,
            isLate: card.isOverdue,
            part: null,
            tile: <BankTile name={account.name} />,
            to: '/cards',
          },
        ]
      : [],
  );
  const charges = upcoming.map(charge => ({
    id: charge.id,
    date: charge.date,
    title: charge.name ?? t('Sem nome'),
    amount: charge.amount,
    isLate: charge.isLate,
    part: charge.installment,
    tile: (
      <IconTile
        look={lookForMerchant(charge.name, {
          id: charge.category,
          name: charge.category === null ? '' : nameOf(charge.category),
        })}
      />
    ),
    to: '/subscriptions',
  }));
  const lines = [...bills, ...charges].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  return (
    <Card title={t('A seguir')}>
      {lines.length === 0 && (
        <CardNote>
          <Trans>Nada previsto para os próximos dias.</Trans>
        </CardNote>
      )}
      {lines.slice(0, SHOWN).map(line => (
        <ListRow
          key={line.id}
          leading={line.tile}
          title={line.title}
          subtitle={
            <>
              <DueDay date={line.date} today={today} isLate={line.isLate} />
              {line.part && (
                <Text>
                  {t('{{number}} de {{total}}', {
                    number: line.part.number,
                    total: line.part.total,
                  })}
                </Text>
              )}
            </>
          }
          value={<Amount value={line.amount} isBare />}
          onPress={() => void navigate(line.to)}
        />
      ))}
    </Card>
  );
}
