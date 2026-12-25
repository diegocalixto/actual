import React from 'react';

import { Card } from '#components/kit/Card';
import { CategoryRings } from '#components/spending/CategoryRings';
import { useNavigate } from '#hooks/useNavigate';
import { formatMonth, sentence } from '#insights/format';
import type { MonthSpending } from '#insights/spending';

import { EmptyMonthNote } from './EmptyMonthNote';

/** Two rows of them; the rest is a tap away, in Gastos. */
const CATEGORIES_SHOWN = 10;

/** Where the month went, on the desktop's Início. */
export function TodayMonth({
  spending,
  until,
}: {
  spending: MonthSpending;
  /** The last day the banks were read, when it is not today. */
  until: string | null;
}) {
  const navigate = useNavigate();
  const { totals, categories, month } = spending;

  return (
    <Card title={sentence(formatMonth(month))}>
      {categories.length === 0 ? (
        <EmptyMonthNote month={month} until={until} />
      ) : (
        <CategoryRings
          categories={categories.slice(0, CATEGORIES_SHOWN)}
          total={totals.spending}
          onOpen={category =>
            void navigate(`/spending?category=${encodeURIComponent(category)}`)
          }
        />
      )}
    </Card>
  );
}
