import React from 'react';
import { useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { usePlaces } from '#components/appshell/navigation';
import { KitColumns, KitPage } from '#components/kit/KitPage';
import { nextPayday } from '#insights/payday';
import { sortQuestions } from '#insights/questions';
import { findCommitments, upcomingCharges } from '#insights/recurring';
import { spendingOfMonth } from '#insights/spending';
import { useAutopilot, useLedger, useWallet } from '#insights/useInsights';
import type { Ledger } from '#insights/useInsights';

import { PlaceTile } from './PlaceTile';
import { ReadBanksButton } from './ReadBanksButton';
import { TodayHero } from './TodayHero';
import { TodayMonth } from './TodayMonth';
import { TodayUpcoming } from './TodayUpcoming';
import { usePlaceFacts } from './usePlaceFacts';

/** Signature of this fork. A person's name, so it is never translated. */
const SIGNATURE = 'Diego Calixto';

/** How far ahead "next" reaches. */
const DAYS_AHEAD = 16;

function salaryCategories({
  categories,
  entries,
}: Ledger): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const { category } of entries) {
    if (
      category !== null &&
      categories.kindOf(category) === 'classifiedIncome' &&
      /sal[aá]rio|salary|paycheck/i.test(categories.nameOf(category) ?? '')
    ) {
      ids.add(category);
    }
  }
  return ids;
}

/**
 * Início: one figure and six buttons. The figure is how much there is; each
 * button says how one side of it is going and opens the screen that explains.
 * What needs the user lights the button it is behind, so nothing here is a
 * notice to read. The desktop has room for two answers more: where the month
 * went, and what comes next.
 */
export function TodayPage() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const ledger = useLedger();
  const wallet = useWallet();
  const { status } = useAutopilot();
  const places = usePlaces();

  const { entries, categories, today, known, knownUntil } = ledger;
  const commitments = findCommitments(
    entries,
    categories.nameOf,
    today,
    status?.names,
    knownUntil,
  );
  const payday = nextPayday(entries, salaryCategories(ledger), today, known);
  const expected =
    payday === null
      ? 0
      : upcomingCharges(commitments, today, Math.max(0, payday.daysLeft - 1))
          .map(({ amount }) => amount)
          .reduce((sum, amount) => sum + amount, 0);
  const facts = usePlaceFacts({
    ledger,
    wallet,
    commitments,
    missing: sortQuestions(status?.questions).open.length,
  });
  const readBanks = <ReadBanksButton freshness={wallet.freshness} />;

  return (
    <KitPage
      title={t('Início')}
      place={null}
      actions={isNarrowWidth ? readBanks : undefined}
    >
      <TodayHero
        total={wallet.total}
        payday={payday}
        expected={expected}
        trailing={isNarrowWidth ? undefined : readBanks}
      />
      <nav
        aria-label={t('O que você quer ver')}
        style={{
          display: 'grid',
          flex: isNarrowWidth ? '1 1 auto' : undefined,
          gridTemplateColumns: isNarrowWidth
            ? 'repeat(2, minmax(0, 1fr))'
            : 'repeat(auto-fit, minmax(172px, 1fr))',
          gridAutoRows: isNarrowWidth ? 'minmax(154px, 1fr)' : '196px',
          gap: isNarrowWidth ? 12 : 16,
          // On a tall screen the buttons grow, and then stop.
          maxHeight: isNarrowWidth ? 680 : undefined,
        }}
      >
        {places.map(place => (
          <PlaceTile
            key={place.id}
            item={place}
            fact={facts[place.id as keyof typeof facts]}
          />
        ))}
      </nav>
      {!isNarrowWidth && !ledger.isLoading && (
        <KitColumns
          left={
            <TodayMonth
              spending={spendingOfMonth(entries, today.slice(0, 7), categories)}
              until={known < today ? known : null}
            />
          }
          right={
            <TodayUpcoming
              upcoming={upcomingCharges(commitments, today, DAYS_AHEAD)}
              cards={wallet.cards}
              today={today}
              nameOf={categories.nameOf}
            />
          }
        />
      )}
      <View style={{ alignItems: 'center' }}>
        <Text
          style={{
            fontSize: 11,
            letterSpacing: 0.7,
            color: 'var(--dfl-text-3)',
          }}
        >
          {SIGNATURE}
        </Text>
      </View>
    </KitPage>
  );
}
