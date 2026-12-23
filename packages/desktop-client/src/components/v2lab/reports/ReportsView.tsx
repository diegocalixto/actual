import React from 'react';
import type { ReactNode } from 'react';
import { Trans } from 'react-i18next';

import { SvgFilter2 } from '@actual-app/components/icons/v2';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { MonthChip } from '#components/v2lab/MonthChip';

import { EmptyPanel } from './EmptyPanel';
import { LabPill } from './LabPill';
import { ReportsBreakdown } from './ReportsBreakdown';
import type { ReportsBreakdownData } from './ReportsBreakdown';
import { ReportsCategoryDonut } from './ReportsCategoryDonut';
import { ReportsHeroChart } from './ReportsHeroChart';
import { ReportsKpis } from './ReportsKpis';
import { ReportsMonthlyComparison } from './ReportsMonthlyComparison';
import { capitaliseMonth } from './reportsPeriodControl';
import type {
  ReportsDetailLink,
  ReportsPeriodControl,
} from './reportsPeriodControl';
import type { DayPoint, ExpenseCategory } from './reportsTypes';

export type { DayPoint, ExpenseCategory } from './reportsTypes';
export type {
  ReportsDetailLink,
  ReportsPeriodControl,
} from './reportsPeriodControl';
export type { CategoryHue } from './reportsTokens';

/**
 * The approved Reports, as one composition: the period in four figures, how it
 * unfolded, where it went and how it compares. It runs no query — everything
 * arrives as `data`, and the tokens it paints with come from whichever class
 * the caller has already put on an ancestor.
 *
 * Each figure is printed once. The ranking of categories repeated the donut's
 * own list, and the totals under the curve repeated the tiles above it.
 */

type Comparison = {
  average: number;
  /** `null` when the base is not positive; the chip is then omitted. */
  change: number | null;
  spark: number[];
};

export type ReportsViewData = {
  periodLabel: string;
  scopeLabel: string;
  previousPeriodLabel: string;
  kpis: {
    income: { value: number; change: number | null };
    expenses: { value: number; change: number | null };
    net: { value: number; change: number | null };
    savingsRate: { value: number; points: number | null };
  };
  series: DayPoint[];
  axisMin: number;
  axisMax: number;
  axisTicks: number[];
  xTicks: number[];
  totals: { income: number; expenses: number; net: number };
  /**
   * What the tiles leave out — extraordinary inflows, inflows awaiting a
   * category, the uncategorized share of the spending, refunds — with the
   * definition the page counts by.
   */
  breakdown?: ReportsBreakdownData;
  defaultHoverIndex: number;
  /** How to write an x-axis tick. */
  formatXTick: (day: number) => string;
  categories: (ExpenseCategory & { share: number })[];
  monthly: { income: Comparison; expenses: Comparison; net: Comparison };
  monthCount: number;
  /** The months the comparison cannot vouch for whole, in one sentence. */
  monthlyNote?: string;
  isLoading: boolean;
  /** Bottom-right note: the byline. */
  footnote?: ReactNode;
  /** The period's controls. */
  period: ReportsPeriodControl;
  /** The detailed reports the chart's "more" opens. Absent ⇒ no menu. */
  detailReports?: ReportsDetailLink[];
  /** Opens the report the monthly comparison summarises. Absent ⇒ no link. */
  onOpenFullComparison?: () => void;
  /** Opens the transactions a category row adds up, in the period shown. */
  onOpenCategory?: (category: ExpenseCategory) => void;
  /** Opens the period's inflows still without a category. */
  onOpenPendingInflows?: () => void;
};

export function ReportsView({ data }: { data: ReportsViewData }) {
  const hasSeries = data.series.length > 1;
  const hasCategories = data.categories.length > 0;
  const { period } = data;

  return (
    <View
      style={{
        flex: 1,
        overflowY: 'auto',
        backgroundColor: 'var(--dfl-canvas)',
        color: 'var(--dfl-text)',
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 1620,
          alignSelf: 'center',
          flexShrink: 0,
          padding: '16px 36px 14px',
          gap: 15,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <View style={{ gap: 4, paddingLeft: 2 }}>
            <h1
              style={{
                margin: 0,
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: -0.8,
                color: 'var(--dfl-text)',
              }}
            >
              <Trans>Reports</Trans>
            </h1>
            <Text style={{ fontSize: 13.5, color: 'var(--dfl-text-2)' }}>
              <Trans>O mês em gráficos</Trans>
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <MonthChip
              label={data.periodLabel}
              onPrevious={period.onPrevious}
              onNext={period.onNext}
              canGoPrevious={period.canGoPrevious}
              canGoNext={period.canGoNext}
            />
            <LabPill Icon={SvgFilter2}>{data.scopeLabel}</LabPill>
          </View>
        </View>

        <ReportsKpis
          kpis={data.kpis}
          previousPeriodLabel={data.previousPeriodLabel}
        />

        {data.breakdown && (
          <ReportsBreakdown
            compact
            breakdown={data.breakdown}
            onOpenPendingInflows={data.onOpenPendingInflows}
          />
        )}

        <View
          style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16 }}
        >
          {/* Left, and dominant: how the period unfolded. */}
          <View style={{ flex: '1.62 1 0', minWidth: 0, gap: 16 }}>
            {hasSeries ? (
              <ReportsHeroChart
                // A new period is a new plot: the day last pointed at may not
                // exist in a shorter month.
                key={period.month}
                period={period}
                detailReports={data.detailReports}
                series={data.series}
                axisMin={data.axisMin}
                axisMax={data.axisMax}
                axisTicks={data.axisTicks}
                xTicks={data.xTicks}
                defaultHoverIndex={data.defaultHoverIndex}
                formatXTick={data.formatXTick}
              />
            ) : (
              <EmptyPanel minHeight={420}>
                {data.isLoading ? (
                  <Trans>Loading the period…</Trans>
                ) : (
                  <Trans>No transactions in this period.</Trans>
                )}
              </EmptyPanel>
            )}
          </View>

          {/* Right: the same period, read other ways. */}
          <View style={{ flex: '1 1 0', minWidth: 0, gap: 16 }}>
            {hasCategories ? (
              <ReportsCategoryDonut
                categories={data.categories}
                onOpenCategory={data.onOpenCategory}
                total={data.totals.expenses}
                // "This month" is true of the current month alone.
                periodLabel={
                  !period.isCurrentMonth
                    ? capitaliseMonth(period.monthLabel)
                    : undefined
                }
              />
            ) : (
              <EmptyPanel>
                {data.isLoading ? (
                  <Trans>Loading categories…</Trans>
                ) : (
                  <Trans>No spending to break down.</Trans>
                )}
              </EmptyPanel>
            )}

            <ReportsMonthlyComparison
              monthly={data.monthly}
              monthCount={data.monthCount}
              note={data.monthlyNote}
              onOpenFullComparison={data.onOpenFullComparison}
            />
          </View>
        </View>

        {data.footnote && (
          <Text
            style={{
              fontSize: 11,
              letterSpacing: 0.6,
              textAlign: 'right',
              // The quietest tier, at full strength: dimmed further it fell
              // under the contrast small type needs.
              color: 'var(--dfl-text-3)',
            }}
          >
            {data.footnote}
          </Text>
        )}
      </View>
    </View>
  );
}
