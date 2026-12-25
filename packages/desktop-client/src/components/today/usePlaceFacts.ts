import { useTranslation } from 'react-i18next';

import type { PlaceId } from '#components/kit/places';
import { usePrivacyMode } from '#hooks/usePrivacyMode';
import { formatMoneyShort } from '#insights/format';
import { recentNotices } from '#insights/notices';
import type { Commitments } from '#insights/recurring';
import { spendingOfMonth } from '#insights/spending';
import type { Ledger, Wallet } from '#insights/useInsights';

import type { PlaceFact } from './PlaceTile';

/** A bill this close is worth saying. */
const DAYS_TO_WARN = 5;
/** Cents of yield land every other day and say nothing. */
const SMALLEST_ENTRY = 100;

/**
 * What each button of Início says. A figure always; a few words only where
 * something changed or waits for an answer, and then the button lights up.
 */
export function usePlaceFacts({
  ledger,
  wallet,
  commitments,
  missing,
}: {
  ledger: Ledger;
  wallet: Wallet;
  commitments: Commitments;
  /** Entries nobody could tell what they are. */
  missing: number;
}): Record<Exclude<PlaceId, 'more'>, PlaceFact> {
  const { t } = useTranslation();
  const isPrivate = usePrivacyMode();
  const { entries, categories, today, isLoading } = ledger;
  const { totals } = spendingOfMonth(entries, today.slice(0, 7), categories);
  const known = (value: number) => (isLoading ? null : value);

  const notices = isLoading
    ? []
    : recentNotices(commitments.charges, entries, today);
  const fees = notices.find(({ kind }) => kind === 'lateFees');
  const news = notices.find(({ kind }) => kind !== 'lateFees');
  const service = news?.name ?? t('Uma delas');

  // The banks list the installments to come; they are not what just happened.
  const last = entries.find(
    ({ date, amount }) => date <= today && Math.abs(amount) >= SMALLEST_ENTRY,
  );

  return {
    spending: {
      value: known(totals.spending),
      ...(fees && {
        isLit: true,
        phrase: isPrivate
          ? t('Juros e multa')
          : t('{{amount}} de juros', { amount: formatMoneyShort(fees.amount) }),
      }),
    },
    cards: { value: wallet.owed, ...billDue(wallet, t) },
    accounts: { value: wallet.inAccounts },
    subscriptions: {
      value: known(commitments.monthlyTotal),
      ...(news && {
        isLit: true,
        phrase:
          news.kind === 'doubled'
            ? t('{{service}} 2×', { service })
            : news.kind === 'raised'
              ? t('{{service}} subiu', { service })
              : t('{{service}} é nova', { service }),
      }),
    },
    entries: {
      value: last ? last.amount : known(0),
      isSigned: true,
      phrase: last?.payeeName ?? null,
      count: missing,
    },
    reports: {
      value: known(totals.classifiedResult),
      isSigned: true,
    },
  };
}

/** The bill that comes first, when it is close or its day went by. */
function billDue(
  wallet: Wallet,
  t: (key: string, values?: Record<string, unknown>) => string,
): Partial<PlaceFact> {
  const [days] = wallet.cards
    .flatMap(({ card }) =>
      card && card.unpaid > 0 && card.daysLeft !== null
        ? [card.isOverdue ? -1 : card.daysLeft]
        : [],
    )
    .sort((a, b) => a - b);
  if (days === undefined || days > DAYS_TO_WARN) {
    return {};
  }
  return {
    isLit: true,
    phrase:
      days < 0
        ? t('Fatura vencida')
        : days === 0
          ? t('Vence hoje')
          : days === 1
            ? t('Vence amanhã')
            : t('Vence em {{days}} dias', { days }),
  };
}
