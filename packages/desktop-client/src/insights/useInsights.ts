import { useEffect, useEffectEvent } from 'react';

import { listen, send } from '@actual-app/core/platform/client/connection';
import type { AutopilotStatus } from '@actual-app/core/shared/autopilot/journal';
import type { AccountCheck } from '@actual-app/core/shared/autopilot/types';
import { lastKnownDay } from '@actual-app/core/shared/bank-reads';
import type { IndicatorCategories } from '@actual-app/core/shared/month-indicators';
import * as monthUtils from '@actual-app/core/shared/months';
import { q } from '@actual-app/core/shared/query';
import type { AccountEntity } from '@actual-app/core/types/models';
import type { ServerEvents } from '@actual-app/core/types/server-events';
import { useQuery as useReactQuery } from '@tanstack/react-query';

import { syncFreshness } from '#accounts/bankData';
import type { SyncFreshness } from '#accounts/bankData';
import { useAccountBalances } from '#hooks/useAccountBalances';
import { useAccounts } from '#hooks/useAccounts';
import { useQuery } from '#hooks/useQuery';
import { useIndicatorCategories } from '#reports/useMonthIndicators';

import { readCardBill } from './cardBill';
import type { CardBill } from './cardBill';
import { entriesQuery, withoutPixOnCredit } from './entries';
import type { Entry } from './entries';

/**
 * The data behind Início, Gastos, Contas, Assinaturas and Revisar: one live
 * query for the money that moved, one for the state of the accounts, one for
 * the autopilot. Every figure on those screens is worked out from these by the
 * pure functions in this folder, so two screens cannot disagree.
 */

/** A year to look back on, and the month it starts in whole. */
export const MONTHS_LOADED = 13;

export type Ledger = {
  entries: readonly Entry[];
  categories: IndicatorCategories;
  today: string;
  /** The last day an account can speak for: see `lastKnownDay`. */
  knownUntil: (accountId: string) => string;
  /** The same for the file as a whole: the account read last. */
  known: string;
  isLoading: boolean;
};

const NO_ENTRIES: readonly Entry[] = [];

export function useLedger(): Ledger {
  const today = monthUtils.currentDay();
  const since = monthUtils.firstDayOfMonth(
    monthUtils.subMonths(today.slice(0, 7), MONTHS_LOADED - 1),
  );
  const { data, isLoading } = useQuery<Entry>(
    () => entriesQuery(since),
    [since],
  );
  const { categories, isLoading: isLoadingCategories } =
    useIndicatorCategories();
  const { data: accounts = [] } = useAccounts();
  const knownDays = new Map(
    accounts
      .filter(account => !account.closed && account.account_sync_source)
      .map(({ id, last_sync }) => [id, lastKnownDay(last_sync, today)]),
  );
  return {
    entries: data === null ? NO_ENTRIES : withoutPixOnCredit(data),
    categories,
    today,
    knownUntil: accountId => knownDays.get(accountId) ?? today,
    known: [...knownDays.values()].sort().at(-1) ?? today,
    isLoading: data === null || isLoading || isLoadingCategories,
  };
}

const AUTOPILOT_KEY = ['autopilot', 'status'];
const AUTOPILOT_TABLES = ['transactions', 'notes', 'accounts', 'payees'];

export function useAutopilot(): {
  status: AutopilotStatus | null;
  isLoading: boolean;
  refresh: () => void;
} {
  const result = useReactQuery({
    queryKey: AUTOPILOT_KEY,
    queryFn: () => send('autopilot-status'),
  });
  const refresh = () => void result.refetch();

  const onSyncEvent = useEffectEvent((event: ServerEvents['sync-event']) => {
    if (
      event.type === 'applied' &&
      event.tables.some(table => AUTOPILOT_TABLES.includes(table))
    ) {
      refresh();
    }
  });
  useEffect(() => listen('sync-event', onSyncEvent), []);

  return { status: result.data ?? null, isLoading: result.isLoading, refresh };
}

export type WalletAccount = {
  account: AccountEntity;
  /** `null` while it loads. */
  balance: number | null;
  isCard: boolean;
  /** Set for a credit card, once its balance is known. */
  card: CardBill | null;
  /** How the account compares with the bank; `null` when it is not linked. */
  check: AccountCheck | null;
};

export type Wallet = {
  accounts: WalletAccount[];
  cards: WalletAccount[];
  /** Accounts kept outside the budget: a house, an investment. */
  outside: WalletAccount[];
  /** Money in the accounts of the budget. */
  inAccounts: number | null;
  /** What the cards owe, positive. */
  owed: number | null;
  /** `inAccounts - owed`. */
  total: number | null;
  freshness: SyncFreshness;
  isLoading: boolean;
};

/** Far enough back for the payments of a bill that closed last month. */
const PAYMENT_DAYS = 70;

export function useWallet(): Wallet {
  const { data: list = [], isLoading } = useAccounts();
  const { status, isLoading: isLoadingStatus } = useAutopilot();
  const open = list.filter(account => !account.closed);
  const balances = useAccountBalances(open.map(account => account.id));
  const cardIds = status?.cardIds ?? [];
  const cardKey = [...cardIds].sort().join(',');
  const today = monthUtils.currentDay();

  const { data: payments } = useQuery<{
    account: string;
    date: string;
    amount: number;
  }>(
    () =>
      cardKey === ''
        ? null
        : q('transactions')
            .filter({
              account: { $oneof: cardKey.split(',') },
              amount: { $gt: 0 },
              'payee.transfer_acct': { $ne: null },
              date: { $gte: monthUtils.subDays(today, PAYMENT_DAYS) },
            })
            .select(['account', 'date', 'amount']),
    [cardKey, today],
  );

  const entries = open.map((account): WalletAccount => {
    const balance = balances[account.id] ?? null;
    const isCard = cardIds.includes(account.id);
    return {
      account,
      balance,
      isCard,
      card:
        isCard && balance !== null
          ? readCardBill(
              status?.cards[account.id] ?? null,
              balance,
              (payments ?? []).filter(({ account: id }) => id === account.id),
              today,
            )
          : null,
      check: status?.checks.find(check => check.account === account.id) ?? null,
    };
  });

  const own = entries.filter(({ account }) => !account.offbudget);
  const sum = (group: WalletAccount[]) =>
    group.every(({ balance }) => balance !== null)
      ? group.reduce((total, { balance }) => total + (balance ?? 0), 0)
      : null;
  // The biggest first: where the money is, and what there is to pay.
  const bySize = (a: WalletAccount, b: WalletAccount) =>
    Math.abs(b.balance ?? 0) - Math.abs(a.balance ?? 0);
  const accounts = own.filter(({ isCard }) => !isCard).sort(bySize);
  const cards = own.filter(({ isCard }) => isCard).sort(bySize);
  const isReady = !isLoading && !isLoadingStatus;
  const inAccounts = isReady ? sum(accounts) : null;
  const onCards = isReady ? sum(cards) : null;

  return {
    accounts,
    cards,
    outside: entries.filter(({ account }) => Boolean(account.offbudget)),
    inAccounts,
    owed: onCards === null ? null : -onCards,
    total:
      inAccounts === null || onCards === null ? null : inAccounts + onCards,
    freshness: syncFreshness(list),
    isLoading: !isReady,
  };
}

/** One account of the wallet, for its own page; `null` when it is closed. */
export function useWalletAccount(
  id: AccountEntity['id'],
): WalletAccount | null {
  const { accounts, cards, outside } = useWallet();
  return (
    [...accounts, ...cards, ...outside].find(
      ({ account }) => account.id === id,
    ) ?? null
  );
}
