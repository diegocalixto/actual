import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { SvgCreditCard, SvgRefresh } from '@actual-app/components/icons/v1';

import { Amount } from '#components/kit/Amount';
import { Card, CardNote } from '#components/kit/Card';
import { IconTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import { ListRow } from '#components/kit/ListRow';
import { categoryHueVar } from '#components/v2lab/categoryHue';
import { iconForCategory } from '#components/v2lab/LabStyle';
import { useNavigate } from '#hooks/useNavigate';
import { formatDay, formatNearDay } from '#insights/format';
import type { Upcoming } from '#insights/recurring';
import type { WalletAccount } from '#insights/useInsights';

type TodayUpcomingProps = {
  upcoming: Upcoming[];
  cards: WalletAccount[];
  today: string;
  nameOf: (categoryId: string) => string | null;
};

const SHOWN = 5;

type Line = {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  amount: number;
  isLate: boolean;
  category: string | null;
  isCard: boolean;
};

/** What is about to be charged: the cards' bills and what repeats. */
export function TodayUpcoming({
  upcoming,
  cards,
  today,
  nameOf,
}: TodayUpcomingProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const near = (day: string) =>
    formatNearDay(day, today, {
      today: t('hoje'),
      yesterday: t('ontem'),
      tomorrow: t('amanhã'),
    });

  const bills = cards.flatMap(({ account, card }): Line[] =>
    card && card.owed > 0 && card.dueDate !== null
      ? [
          {
            id: account.id,
            date: card.dueDate,
            title: account.name,
            subtitle: card.isOverdue
              ? t('Fatura venceu {{day}}', { day: near(card.dueDate) })
              : card.isDueDateEstimated
                ? t('Fatura, por volta de {{day}}', {
                    day: formatDay(card.dueDate),
                  })
                : t('Fatura vence {{day}}', { day: near(card.dueDate) }),
            amount: card.unpaid > 0 ? card.unpaid : card.owed,
            isLate: card.isOverdue,
            category: null,
            isCard: true,
          },
        ]
      : [],
  );
  const lines = [
    ...bills,
    ...upcoming.map(
      (charge): Line => ({
        id: charge.id,
        date: charge.date,
        title: charge.name ?? t('Sem nome'),
        subtitle: charge.installment
          ? t('Parcela {{number}} de {{total}}, {{day}}', {
              ...charge.installment,
              day: near(charge.date),
            })
          : charge.isLate
            ? t('Esperada {{day}}, ainda não apareceu', {
                day: formatDay(charge.date),
              })
            : charge.date < today
              ? // The banks were not read since: it may have come.
                t('Esperada {{day}}', { day: near(charge.date) })
              : t('Por volta de {{day}}', { day: near(charge.date) }),
        amount: charge.amount,
        isLate: charge.isLate,
        category: charge.category,
        isCard: false,
      }),
    ),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Card
      title={t('Próximas cobranças')}
      trailing={
        <KitButton
          look="link"
          size="small"
          onPress={() => void navigate('/subscriptions')}
        >
          <Trans>Ver todas</Trans>
        </KitButton>
      }
    >
      {lines.length === 0 && (
        <CardNote>
          <Trans>Nada previsto para os próximos dias.</Trans>
        </CardNote>
      )}
      {lines.slice(0, SHOWN).map(line => (
        <ListRow
          key={line.id}
          leading={
            <IconTile
              Icon={
                line.isCard
                  ? SvgCreditCard
                  : line.category
                    ? iconForCategory(nameOf(line.category) ?? '')
                    : SvgRefresh
              }
              hue={
                line.isCard
                  ? 'var(--dfl-hue-blue)'
                  : categoryHueVar(line.category)
              }
            />
          }
          title={line.title}
          subtitle={line.subtitle}
          value={
            <Amount
              value={line.amount}
              style={{ fontSize: 15, fontWeight: 600 }}
            />
          }
          onPress={() =>
            void navigate(line.isCard ? '/accounts' : '/subscriptions')
          }
        />
      ))}
    </Card>
  );
}
