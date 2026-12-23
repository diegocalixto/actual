import React from 'react';
import { useTranslation } from 'react-i18next';

import type { IndicatorCategories } from '@actual-app/core/shared/month-indicators';

import { Amount } from '#components/kit/Amount';
import { Card } from '#components/kit/Card';
import { CategoryTile } from '#components/kit/IconTile';
import { ListRow } from '#components/kit/ListRow';
import type { Entry } from '#insights/entries';
import { monthOf } from '#insights/spending';

/** Cents of yield are income too, and not worth a line. */
const SMALLEST = 100;

/**
 * What came in during the month, by category. With a single source there is
 * nothing to break down: the total beside the spending already said it.
 */
export function IncomeCard({
  entries,
  month,
  categories,
}: {
  entries: readonly Entry[];
  month: string;
  categories: IndicatorCategories;
}) {
  const { t } = useTranslation();
  const sums = new Map<string, number>();
  for (const entry of entries) {
    const kind = categories.kindOf(entry.category);
    if (
      monthOf(entry) === month &&
      entry.category !== null &&
      (kind === 'classifiedIncome' || kind === 'extraordinaryIncome')
    ) {
      sums.set(entry.category, (sums.get(entry.category) ?? 0) + entry.amount);
    }
  }
  const rows = [...sums]
    .filter(([, amount]) => Math.abs(amount) >= SMALLEST)
    .sort((a, b) => b[1] - a[1]);
  if (rows.length < 2) {
    return null;
  }

  return (
    <Card title={t('Entradas do mês')}>
      {rows.map(([id, amount]) => {
        const name = categories.nameOf(id);
        return (
          <ListRow
            key={id}
            leading={<CategoryTile id={id} name={name} />}
            title={name}
            value={
              <Amount
                value={amount}
                tone="good"
                style={{ fontSize: 15, fontWeight: 600 }}
              />
            }
          />
        );
      })}
    </Card>
  );
}
