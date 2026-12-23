import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { Card, CardBody } from '#components/kit/Card';
import { CategoryTile } from '#components/kit/IconTile';
import { KitButton } from '#components/kit/KitButton';
import { ListRow } from '#components/kit/ListRow';
import { Meter } from '#components/kit/Meter';
import { categoryHueVar } from '#components/v2lab/categoryHue';
import { useNavigate } from '#hooks/useNavigate';
import { formatMonth, sentence } from '#insights/format';
import type { MonthSpending, Usual } from '#insights/spending';

import { EmptyMonthNote } from './EmptyMonthNote';
import { VersusUsual } from './VersusUsual';

/** Enough to say where the month is going; the rest is a tap away. */
const CATEGORIES_SHOWN = 4;

/** The month so far: what went out, against what is usual and what came in. */
export function TodayMonth({
  spending,
  usual,
  until,
}: {
  spending: MonthSpending;
  usual: Usual | null;
  /** See `VersusUsual`. */
  until: string | null;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { totals, categories, month } = spending;
  const income = totals.classifiedIncome + totals.extraordinaryIncome;
  const biggest = categories[0]?.amount ?? 0;

  return (
    <Card
      title={sentence(formatMonth(month))}
      trailing={
        <KitButton
          look="link"
          size="small"
          onPress={() => void navigate('/spending')}
        >
          <Trans>Ver gastos</Trans>
        </KitButton>
      }
    >
      <CardBody>
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 13, color: 'var(--dfl-text-2)' }}>
            <Trans>Você gastou</Trans>
          </Text>
          <Amount
            value={totals.spending}
            style={{ fontSize: 27, fontWeight: 700, letterSpacing: -0.7 }}
          />
          <VersusUsual
            spent={totals.spending}
            usual={usual?.total ?? null}
            until={until}
          />
        </View>
        {income > 0 && (
          <View style={{ gap: 7 }}>
            <Meter
              share={totals.spending / income}
              color={
                totals.spending > income
                  ? 'var(--dfl-negative)'
                  : 'var(--kit-accent)'
              }
              height={8}
            />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: 12,
                fontSize: 13,
                color: 'var(--dfl-text-2)',
              }}
            >
              <Text>
                <Trans>Entrou</Trans>{' '}
                <Amount value={income} style={{ fontWeight: 600 }} />
              </Text>
              <Text>
                {totals.spending > income ? t('Faltou') : t('Sobrou')}{' '}
                <Amount
                  value={Math.abs(income - totals.spending)}
                  tone={totals.spending > income ? 'bad' : 'good'}
                  style={{ fontWeight: 600 }}
                />
              </Text>
            </View>
          </View>
        )}
      </CardBody>
      {categories.length === 0 && (
        <EmptyMonthNote month={month} until={until} />
      )}
      {categories.slice(0, CATEGORIES_SHOWN).map(category => (
        <ListRow
          key={category.id}
          leading={<CategoryTile id={category.id} name={category.name} />}
          title={category.name ?? t('Sem categoria')}
          value={
            <Amount
              value={category.amount}
              style={{ fontSize: 15, fontWeight: 600 }}
            />
          }
          footer={
            <View style={{ paddingLeft: 50 }}>
              <Meter
                share={category.amount / biggest}
                color={categoryHueVar(category.id)}
                height={5}
              />
            </View>
          }
          onPress={() =>
            void navigate(
              `/spending?category=${encodeURIComponent(category.id)}`,
            )
          }
        />
      ))}
    </Card>
  );
}
