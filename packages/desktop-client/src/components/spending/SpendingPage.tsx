import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { Card, CardBody } from '#components/kit/Card';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { MonthBars } from '#components/kit/MonthBars';
import { Segmented } from '#components/kit/Segmented';
import { EmptyMonthNote } from '#components/today/EmptyMonthNote';
import { VersusUsual } from '#components/today/VersusUsual';
import { formatMonth, sentence } from '#insights/format';
import {
  firstWholeMonth,
  monthsAvailable,
  spendingOfMonth,
  usualSpending,
} from '#insights/spending';
import { useLedger } from '#insights/useInsights';

import { IncomeCard } from './IncomeCard';
import { SpendingList } from './SpendingList';

/** Half a year side by side still leaves each bar wide enough for a thumb. */
const MONTHS_SHOWN = 6;

type Grouping = 'categories' | 'places';

/**
 * Gastos: where the money of a month went.
 *
 * One list that opens in place — a category into its shops, a shop into its
 * purchases — instead of a chain of pages, and the months above it as the way
 * to go back in time. Which month and which category are open live in the
 * address, so a tap on Início lands on the right line and "back" works.
 */
export function SpendingPage() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const [params, setParams] = useSearchParams();
  const [grouping, setGrouping] = useState<Grouping>('categories');
  const { entries, categories, today, known, isLoading } = useLedger();

  const current = today.slice(0, 7);
  const months = monthsAvailable(entries, today, MONTHS_SHOWN);
  const asked = params.get('month');
  const month = asked && months.includes(asked) ? asked : current;
  const spending = spendingOfMonth(entries, month, categories);
  const usual = usualSpending(entries, month, known, categories);
  const until = known < today ? known : null;
  const { totals } = spending;
  const income = totals.classifiedIncome + totals.extraordinaryIncome;
  const left = income - totals.spending;
  const isPartial = month < (firstWholeMonth(entries) ?? month);
  const incomeCard = (
    <IncomeCard entries={entries} month={month} categories={categories} />
  );

  function select(changes: { month?: string; category?: string | null }) {
    setParams(
      previous => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === undefined) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
        }
        return next;
      },
      { replace: true },
    );
  }

  return (
    <KitPage
      title={t('Gastos')}
      subtitle={t('Para onde o dinheiro foi, mês a mês')}
    >
      {!isLoading && (
        <KitColumns
          weights={[5, 7]}
          left={
            <>
              <Card>
                <CardBody style={{ padding: '16px 16px 14px', gap: 16 }}>
                  <View style={{ gap: 4 }}>
                    <Text
                      style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}
                    >
                      {sentence(formatMonth(month))}
                    </Text>
                    <Amount
                      value={totals.spending}
                      style={{
                        fontSize: 32,
                        fontWeight: 700,
                        letterSpacing: -0.9,
                        lineHeight: 1.15,
                      }}
                    />
                    <VersusUsual
                      spent={totals.spending}
                      usual={usual?.total ?? null}
                      until={until}
                      isWholeMonth={month < known.slice(0, 7)}
                    />
                    {isPartial && (
                      <Text
                        style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}
                      >
                        <Trans>Os bancos só entregaram parte deste mês</Trans>
                      </Text>
                    )}
                  </View>
                  <MonthBars
                    months={months.map(each => ({
                      month: each,
                      amount: spendingOfMonth(entries, each, categories).totals
                        .spending,
                    }))}
                    selected={month}
                    current={current}
                    onSelect={each => select({ month: each, category: null })}
                  />
                </CardBody>
                <View
                  style={{
                    flexDirection: 'row',
                    borderTop: '1px solid var(--dfl-line)',
                  }}
                >
                  <Fact label={t('Entrou')} value={income} />
                  <View
                    style={{ width: 1, backgroundColor: 'var(--dfl-line)' }}
                  />
                  <Fact
                    label={left < 0 ? t('Faltou') : t('Sobrou')}
                    value={Math.abs(left)}
                    tone={left < 0 ? 'bad' : 'good'}
                  />
                </View>
              </Card>
              {!isNarrowWidth && incomeCard}
            </>
          }
          right={
            <>
              <Card
                title={
                  grouping === 'categories'
                    ? t('Por categoria')
                    : t('Por lugar')
                }
                trailing={
                  <Segmented
                    label={t('Agrupar gastos')}
                    options={[
                      { id: 'categories', label: t('Categorias') },
                      { id: 'places', label: t('Lugares') },
                    ]}
                    value={grouping}
                    onChange={setGrouping}
                  />
                }
              >
                {spending.isEmpty || spending.categories.length === 0 ? (
                  <EmptyMonthNote month={month} until={until} />
                ) : (
                  <SpendingList
                    key={`${month}-${grouping}`}
                    spending={spending}
                    usual={usual}
                    grouping={grouping}
                    today={today}
                    openCategory={params.get('category')}
                    onOpenCategory={category => select({ category })}
                  />
                )}
              </Card>
              {isNarrowWidth && incomeCard}
            </>
          }
        />
      )}
    </KitPage>
  );
}

function Fact({
  label,
  value,
  tone = 'plain',
}: {
  label: string;
  value: number;
  tone?: 'plain' | 'good' | 'bad';
}) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 3, padding: '12px 16px 14px' }}>
      <Text style={{ fontSize: 12.5, color: 'var(--dfl-text-2)' }}>
        {label}
      </Text>
      <Amount
        value={value}
        tone={tone}
        style={{ fontSize: 16.5, fontWeight: 650 }}
      />
    </View>
  );
}
