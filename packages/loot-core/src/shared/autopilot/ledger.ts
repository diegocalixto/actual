import { differenceInCalendarDays } from '#shared/months';

import type { AutopilotInput, AutopilotTransaction } from './types';

/**
 * The transactions as the plan sees them while it is being made: each step
 * reads what the ones before it decided, so a payment linked in the first is
 * not categorized in the last. Nothing here touches the database.
 */
export type Ledger = {
  all: () => AutopilotTransaction[];
  get: (id: string) => AutopilotTransaction | undefined;
  update: (id: string, changes: Partial<AutopilotTransaction>) => void;
  add: (transaction: AutopilotTransaction) => void;
  remove: (id: string) => void;
  /** Accounts whose entries are purchases on credit. */
  isCard: (accountId: string) => boolean;
  /** The last day an account can speak for. */
  knownUntil: (accountId: string) => string;
};

export function createLedger(input: AutopilotInput): Ledger {
  const inScope = new Set(
    input.accounts
      .filter(account => !account.isOffBudget && !account.isClosed)
      .map(account => account.id),
  );
  const knownUntil = new Map(
    input.accounts.map(account => [account.id, account.knownUntil]),
  );
  const byId = new Map<string, AutopilotTransaction>();
  const cards = new Set<string>();
  for (const transaction of input.transactions) {
    if (!inScope.has(transaction.account)) {
      continue;
    }
    byId.set(transaction.id, transaction);
    if (transaction.entry?.isCardEntry) {
      cards.add(transaction.account);
    }
  }

  return {
    all: () => [...byId.values()],
    get: id => byId.get(id),
    update: (id, changes) => {
      const current = byId.get(id);
      if (current) {
        byId.set(id, { ...current, ...changes });
      }
    },
    add: transaction => {
      byId.set(transaction.id, transaction);
    },
    remove: id => {
      byId.delete(id);
    },
    isCard: accountId => cards.has(accountId),
    knownUntil: accountId => knownUntil.get(accountId) ?? input.today,
  };
}

export function daysBetween(a: string, b: string): number {
  return Math.abs(differenceInCalendarDays(a, b));
}

/** What the bank printed, or what was typed when it printed nothing. */
export function printedText(transaction: AutopilotTransaction): string {
  return transaction.importedPayee ?? transaction.notes ?? '';
}
