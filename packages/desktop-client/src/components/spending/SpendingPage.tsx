import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { View } from '@actual-app/components/view';

import { Amount } from '#components/kit/Amount';
import { Card } from '#components/kit/Card';
import { CategoryTile } from '#components/kit/IconTile';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { ListRow } from '#components/kit/ListRow';
import { MonthBars } from '#components/kit/MonthBars';
import { HeadChip, HeadFigure } from '#components/kit/PlaceHead';
import { EmptyMonthNote } from '#components/today/EmptyMonthNote';
import {
  firstWholeMonth,
  monthsAvailable,
  spendingOfMonth,
  usualSpending,
} from '#insights/spending';
import type { CategorySpending } from '#insights/spending';
import { MONTHS_LOADED, useLedger } from '#insights/useInsights';

import { CategoryRings } from './CategoryRings';
import { IncomeCard } from './IncomeCard';
import { PlaceRows } from './PlaceRows';
import { UsualChip } from './UsualChip';

/**
 * Gastos: where the money of a month went.
 *
 * A drawing for each category, and one tap into it: the same screen again,
 * about that category alone, down to the shops and each purchase. Which month
 * and which category are open live in the address, so a tap on Início lands on
 * the right one and the way back is the way one came. The desktop has room for
 * both at once, side by side.
 */
export function SpendingPage() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const [params, setParams] = useSearchParams();
  const { entries, categories, today, known, isLoading } = useLedger();

  const current = today.slice(0, 7);
  const months = monthsAvailable(entries, today, MONTHS_LOADED);
  const asked = params.get('month');
  const month = asked && months.includes(asked) ? asked : current;
  const byMonth = months.map(each =>
    spendingOfMonth(entries, each, categories),
  );
  const spending =
    byMonth.find(each => each.month === month) ??
    spendingOfMonth(entries, month, categories);
  const usual = usualSpending(entries, month, known, categories);
  const until = known < today ? known : null;
  const { totals } = spending;
  const left = totals.classifiedResult;
  const isPartial = month < (firstWholeMonth(entries) ?? month);

  const openId = params.get('category');
  const amountIn = (of: (typeof byMonth)[number]) =>
    of.categories.find(({ id }) => id === openId)?.amount ?? 0;
  const open: CategorySpending | null =
    openId === null || isLoading
      ? null
      : (spending.categories.find(({ id }) => id === openId) ?? {
          id: openId,
          name: categories.nameOf(openId),
          amount: 0,
          entries: [],
          places: [],
        });
  // The desktop keeps the month in place and opens the category beside it.
  const alone = isNarrowWidth ? open : null;

  function select(next: { month?: string; category?: string | null }) {
    const isGoingIn = Boolean(next.category);
    setParams(
      previous => {
        const changed = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(next)) {
          if (value === null || value === undefined) {
            changed.delete(key);
          } else {
            changed.set(key, value);
          }
        }
        return changed;
      },
      // Going into a category is a step to come back from; a month is not.
      { replace: !(isGoingIn && isNarrowWidth) },
    );
  }

  const bars = months.length > 1 && (
    <MonthBars
      months={byMonth.map(each => ({
        month: each.month,
        amount: alone ? amountIn(each) : each.totals.spending,
      }))}
      selected={month}
      onSelect={each => select({ month: each })}
    />
  );
  const placesOf = (of: { places: CategorySpending['places'] }) => (
    <PlaceRows
      key={`${month}-${openId ?? 'all'}`}
      places={of.places}
      today={today}
      nameOf={categories.nameOf}
    />
  );

  if (alone) {
    return (
      <KitPage
        title={alone.name ?? t('Sem categoria')}
        place="spending"
        head={
          <>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}
            >
              <CategoryTile id={alone.id} name={alone.name} size={62} isRound />
              <View
                style={{ flex: 1, minWidth: 0, containerType: 'inline-size' }}
              >
                <HeadFigure value={alone.amount} size={40} />
              </View>
            </View>
            <UsualChip
              spent={alone.amount}
              usual={usual ? (usual.byCategory.get(alone.id) ?? 0) : null}
            />
          </>
        }
        headAside={bars}
      >
        {alone.places.length === 0 ? (
          <EmptyMonthNote month={month} until={until} />
        ) : (
          <View>{placesOf(alone)}</View>
        )}
      </KitPage>
    );
  }

  const isEmpty = spending.isEmpty || spending.categories.length === 0;
  const others = (
    <>
      {spending.credits.length > 0 && (
        <Card title={t('Voltou')}>
          {spending.credits.map(credit => (
            <ListRow
              key={credit.id}
              leading={<CategoryTile id={credit.id} name={credit.name} />}
              title={credit.name ?? t('Sem categoria')}
              value={
                <Amount value={-credit.amount} tone="good" isBare isSigned />
              }
            />
          ))}
        </Card>
      )}
      <IncomeCard entries={entries} month={month} categories={categories} />
    </>
  );

  return (
    <KitPage
      title={t('Gastos')}
      place="spending"
      head={
        <>
          <HeadFigure value={isLoading ? null : totals.spending} />
          {!isLoading && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <UsualChip spent={totals.spending} usual={usual?.total ?? null} />
              {isPartial && (
                <HeadChip icon="alert">{t('Mês incompleto')}</HeadChip>
              )}
              {!isNarrowWidth && left !== 0 && (
                <HeadChip>
                  {left > 0 ? t('Sobrou') : t('Faltou')}{' '}
                  <Amount
                    value={Math.abs(left)}
                    isShort
                    style={{ color: 'inherit' }}
                  />
                </HeadChip>
              )}
            </View>
          )}
        </>
      }
      headAside={!isLoading && bars}
    >
      {!isLoading &&
        (isEmpty ? (
          <EmptyMonthNote month={month} until={until} />
        ) : isNarrowWidth ? (
          <>
            <CategoryRings
              categories={spending.categories}
              total={totals.spending}
              onOpen={category => select({ category })}
            />
            <Card title={t('Onde')}>{placesOf(spending)}</Card>
            {others}
          </>
        ) : (
          <KitColumns
            left={
              <>
                <CategoryRings
                  categories={spending.categories}
                  total={totals.spending}
                  selected={openId}
                  onOpen={category =>
                    select({ category: category === openId ? null : category })
                  }
                />
                {others}
              </>
            }
            right={
              <Card
                title={open ? (open.name ?? t('Sem categoria')) : t('Onde')}
              >
                {open && open.places.length === 0 ? (
                  <EmptyMonthNote month={month} until={until} />
                ) : (
                  placesOf(open ?? spending)
                )}
              </Card>
            }
          />
        ))}
    </KitPage>
  );
}
