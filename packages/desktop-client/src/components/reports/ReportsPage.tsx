import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { Card } from '#components/kit/Card';
import { GlyphLinks } from '#components/kit/GlyphLinks';
import type { GlyphLink } from '#components/kit/GlyphLinks';
import { IconTile } from '#components/kit/IconTile';
import { KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { LOOK } from '#components/kit/looks';
import { MonthBars } from '#components/kit/MonthBars';
import { HeadChip, HeadFigure } from '#components/kit/PlaceHead';
import { EmptyMonthNote } from '#components/today/EmptyMonthNote';
import { useDashboardPages } from '#hooks/useDashboardPages';
import { monthFlow } from '#insights/monthFlow';
import { monthsAvailable, spendingOfMonth } from '#insights/spending';
import { MONTHS_LOADED, useLedger } from '#insights/useInsights';
import { useOpenIndicatorTransactions } from '#reports/useOpenIndicatorTransactions';

import { FlowChart } from './FlowChart';

const UNKNOWN_INFLOW = { glyph: 'question', color: '#a8620e' } as const;

/**
 * Relatórios: how the months compare, and how one of them unfolded. What came
 * in and what went out stand side by side for each month, what was left is
 * the figure at the top, and the older, detailed reports are at the foot.
 * Where the money went is Gastos, and is not told again here.
 */
export function ReportsPage() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const [params, setParams] = useSearchParams();
  const openTransactions = useOpenIndicatorTransactions();
  const { entries, categories, today, known, isLoading } = useLedger();
  const links = useDetailedReports();

  const current = today.slice(0, 7);
  const months = monthsAvailable(entries, today, MONTHS_LOADED);
  const asked = params.get('month');
  const month = asked && months.includes(asked) ? asked : current;
  const byMonth = months.map(each =>
    spendingOfMonth(entries, each, categories),
  );
  const { totals, isEmpty } =
    byMonth.find(each => each.month === month) ??
    spendingOfMonth(entries, month, categories);

  return (
    <KitPage
      title={t('Relatórios')}
      place="reports"
      head={
        <>
          <HeadFigure value={isLoading ? null : totals.classifiedResult} />
          {!isLoading && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <HeadChip icon="down">
                <Trans>Entrou</Trans>{' '}
                <Amount
                  value={totals.classifiedIncome}
                  isShort
                  style={{ color: 'inherit' }}
                />
              </HeadChip>
              <HeadChip icon="up">
                <Trans>Saiu</Trans>{' '}
                <Amount
                  value={totals.spending}
                  isShort
                  style={{ color: 'inherit' }}
                />
              </HeadChip>
            </View>
          )}
        </>
      }
      headAside={
        !isLoading &&
        months.length > 1 && (
          <MonthBars
            months={byMonth.map(each => ({
              month: each.month,
              amount: each.totals.classifiedIncome,
              against: each.totals.spending,
            }))}
            selected={month}
            onSelect={each =>
              setParams(each === current ? {} : { month: each }, {
                replace: true,
              })
            }
          />
        )
      }
    >
      {!isLoading && (
        <>
          {isEmpty ? (
            <EmptyMonthNote
              month={month}
              until={known < today ? known : null}
            />
          ) : (
            <View style={{ padding: isNarrowWidth ? '6px 0 0' : '10px 0 0' }}>
              <FlowChart
                key={month}
                days={monthFlow(entries, month, today, categories)}
              />
            </View>
          )}
          {(totals.pendingInflows !== 0 ||
            totals.extraordinaryIncome !== 0) && (
            <Card>
              {totals.pendingInflows !== 0 && (
                <ListRow
                  leading={<IconTile look={UNKNOWN_INFLOW} />}
                  title={t('Entrou, sem categoria')}
                  subtitle={t('Fora da conta até você dizer o que é')}
                  value={<Amount value={totals.pendingInflows} isBare />}
                  onPress={() =>
                    openTransactions(
                      month,
                      { kind: 'pendingInflows' },
                      t('Entrou, sem categoria'),
                    )
                  }
                />
              )}
              {totals.extraordinaryIncome !== 0 && (
                <ListRow
                  leading={<IconTile look={LOOK.gift} />}
                  title={t('Entrada extra')}
                  subtitle={t('Fora da conta do mês')}
                  value={<Amount value={totals.extraordinaryIncome} isBare />}
                />
              )}
            </Card>
          )}
          <GlyphLinks links={links} columns={4} />
        </>
      )}
    </KitPage>
  );
}

/** The reports with filters of their own, each on its address. */
function useDetailedReports(): GlyphLink[] {
  const { t } = useTranslation();
  const { data: dashboards = [] } = useDashboardPages();
  const [dashboard] = dashboards;
  return [
    {
      id: 'cash-flow',
      label: t('Fluxo de caixa'),
      to: '/reports/cash-flow',
      look: { glyph: 'transfer', color: '#4a7bd0' },
    },
    {
      id: 'net-worth',
      label: t('Patrimônio'),
      to: '/reports/net-worth',
      look: LOOK.growth,
    },
    {
      id: 'spending',
      label: t('Comparar gastos'),
      to: '/reports/spending',
      look: { glyph: 'bars', color: '#7a4bee' },
    },
    ...(dashboard
      ? [
          {
            id: 'dashboard',
            label: t('Painel'),
            to: `/reports/${dashboard.id}`,
            look: LOOK.apps,
          },
        ]
      : []),
  ];
}
