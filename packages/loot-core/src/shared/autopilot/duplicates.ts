import { BANK_SYNC_DOUBT_TAG } from '#shared/bank-sync';

import { isCardPayment } from './bank-entry';
import { daysBetween, printedText } from './ledger';
import type { Ledger } from './ledger';
import { readMerchant } from './merchants';
import type {
  AccountCheck,
  AutopilotAction,
  AutopilotInput,
  AutopilotTransaction,
} from './types';
import { undoKey } from './undo';

/**
 * Entries the bank delivered twice, with the bank itself as the judge.
 *
 * A card line may change id when it settles, so one purchase can arrive as
 * two. Two equal purchases on neighbouring days look exactly the same, which
 * is why likeness alone never removes anything here. An entry goes when the
 * bank stopped listing it and lists its like instead, or when the account is
 * off by that very amount and removing it squares the account.
 */

const MAX_DAYS_APART = 5;
/** A pending line can take this long to come back settled. */
const MAX_DAYS_TO_REPLACE = 10;
/** Two sums that differ by less are the same sum. */
const SAME_SUM = 2;
/** Beyond this many suspects the sums start to agree by accident. */
const MAX_SUSPECTS = 10;

/** The bank has not listed it: it was written down here. */
export function isUnlisted(transaction: AutopilotTransaction): boolean {
  return (
    transaction.importedId === null &&
    !transaction.isCleared &&
    !transaction.isStartingBalance
  );
}

export function checkAccounts(
  input: AutopilotInput,
  ledger: Ledger,
): AccountCheck[] {
  const known = new Map<string, number>();
  const inTransit = new Map<string, number>();
  const seen = new Set<string>();
  for (const transaction of ledger.all()) {
    // A split's parts add up to its parent: `isSplit` marks both, and the
    // caller hands over the parts alone.
    const sums = isUnlisted(transaction) ? inTransit : known;
    sums.set(
      transaction.account,
      (sums.get(transaction.account) ?? 0) + transaction.amount,
    );
    if (transaction.importedId !== null) {
      seen.add(transaction.account);
    }
  }

  const checks: AccountCheck[] = [];
  for (const account of input.accounts) {
    if (
      account.isClosed ||
      account.isOffBudget ||
      account.bankBalance === null ||
      !seen.has(account.id)
    ) {
      continue;
    }
    const total = known.get(account.id) ?? 0;
    checks.push({
      account: account.id,
      known: total,
      bank: account.bankBalance,
      difference: total - account.bankBalance,
      inTransit: inTransit.get(account.id) ?? 0,
    });
  }
  return checks;
}

function isDelivered(transaction: AutopilotTransaction): boolean {
  return (
    transaction.importedId !== null &&
    transaction.transferId === null &&
    !transaction.isSplit &&
    !transaction.isStartingBalance &&
    !transaction.isReconciled
  );
}

function isMarked(transaction: AutopilotTransaction): boolean {
  return Boolean(transaction.notes?.includes(BANK_SYNC_DOUBT_TAG));
}

function samePlace(a: AutopilotTransaction, b: AutopilotTransaction): boolean {
  const first = readMerchant(printedText(a)).key;
  const second = readMerchant(printedText(b)).key;
  const [short, long] =
    first.length <= second.length ? [first, second] : [second, first];
  return short.length >= 3 && long.startsWith(short);
}

/** Of two records of one entry, the one the bank has since replaced. */
function outdatedOf(
  a: AutopilotTransaction,
  b: AutopilotTransaction,
  undelivered: ReadonlySet<string>,
): AutopilotTransaction {
  const score = (transaction: AutopilotTransaction) =>
    (undelivered.has(transaction.id) ? 8 : 0) +
    (transaction.entry?.isBooked ? 0 : 2) +
    (transaction.category === null ? 1 : 0) +
    (isMarked(transaction) ? 1 : 0);
  return score(b) > score(a) || (score(b) === score(a) && b.id > a.id) ? b : a;
}

/** Every way to pick suspects whose amounts add up to `sum`. */
function subsetsAddingTo<T extends { amount: number }>(
  suspects: readonly T[],
  sum: number,
): T[][] {
  const found: T[][] = [];
  const total = 1 << suspects.length;
  for (let mask = 1; mask < total; mask++) {
    let amount = 0;
    const picked: T[] = [];
    for (let i = 0; i < suspects.length; i++) {
      if (mask & (1 << i)) {
        amount += suspects[i].amount;
        picked.push(suspects[i]);
      }
    }
    if (Math.abs(amount - sum) <= SAME_SUM) {
      found.push(picked);
    }
  }
  return found;
}

export function planDuplicates(
  input: AutopilotInput,
  ledger: Ledger,
): AutopilotAction[] {
  const actions: AutopilotAction[] = [];
  const { undone, undelivered } = input.memory;
  /** Listed as pending once, and not listed at all anymore. */
  const isDropped = (transaction: AutopilotTransaction) =>
    undelivered.has(transaction.id) && transaction.entry?.isBooked === false;
  const checkOf = (accountId: string) =>
    checkAccounts(input, ledger).find(({ account }) => account === accountId);

  function remove(
    transaction: AutopilotTransaction,
    keptId: string | null,
    openingId: string | null,
  ) {
    actions.push({
      type: 'removeDuplicate',
      id: transaction.id,
      keptId,
      account: transaction.account,
      amount: transaction.amount,
      openingId,
    });
    ledger.remove(transaction.id);
    if (openingId !== null) {
      const opening = ledger.get(openingId);
      if (opening) {
        ledger.update(openingId, {
          amount: opening.amount + transaction.amount,
        });
      }
    }
  }

  // 1. A bill payment listed twice on the card, when only one left the bank.
  // The money that left is the proof, so the balance only says whether the
  // second line was counted now or already sat in the opening balance.
  for (const repeated of ledger.all()) {
    if (
      !ledger.isCard(repeated.account) ||
      repeated.amount <= 0 ||
      !isDelivered(repeated) ||
      undone.has(undoKey.duplicate(repeated.id)) ||
      !isCardPayment(repeated.entry, printedText(repeated))
    ) {
      continue;
    }
    const kept = ledger
      .all()
      .find(
        other =>
          other.id !== repeated.id &&
          other.account === repeated.account &&
          other.amount === repeated.amount &&
          other.transferId !== null &&
          daysBetween(other.date, repeated.date) <= MAX_DAYS_APART,
      );
    const check = checkOf(repeated.account);
    if (!kept || !check) {
      continue;
    }
    const margin = repeated.amount / 10;
    if (Math.abs(check.difference - repeated.amount) <= margin) {
      remove(repeated, kept.id, null);
      continue;
    }
    const opening = ledger
      .all()
      .find(
        other =>
          other.account === repeated.account &&
          other.isStartingBalance &&
          !other.isReconciled &&
          other.date <= repeated.date,
      );
    if (opening && Math.abs(check.difference) <= margin) {
      remove(repeated, kept.id, opening.id);
    }
  }

  // 2. A pending line the bank dropped, with the same purchase listed instead.
  for (const dropped of ledger.all()) {
    if (
      !isDropped(dropped) ||
      !isDelivered(dropped) ||
      undone.has(undoKey.duplicate(dropped.id))
    ) {
      continue;
    }
    const check = checkOf(dropped.account);
    if (check && Math.abs(check.difference) <= SAME_SUM) {
      continue;
    }
    const instead = ledger
      .all()
      .find(
        other =>
          other.id !== dropped.id &&
          other.account === dropped.account &&
          other.amount === dropped.amount &&
          other.importedId !== null &&
          !undelivered.has(other.id) &&
          daysBetween(other.date, dropped.date) <= MAX_DAYS_TO_REPLACE &&
          samePlace(other, dropped),
      );
    if (instead) {
      remove(dropped, instead.id, null);
    }
  }

  // 3. What only the balance can tell: a purchase that settled under another
  // id, or a pending one that was never charged.
  for (const check of checkAccounts(input, ledger)) {
    if (Math.abs(check.difference) <= SAME_SUM) {
      continue;
    }
    const delivered = ledger
      .all()
      .filter(
        transaction =>
          transaction.account === check.account &&
          isDelivered(transaction) &&
          Math.sign(transaction.amount) === Math.sign(check.difference),
      );
    const suspects = new Map<
      string,
      { keptId: string | null; amount: number }
    >();
    for (const transaction of delivered) {
      if (
        isDropped(transaction) &&
        !undone.has(undoKey.duplicate(transaction.id))
      ) {
        suspects.set(transaction.id, {
          keptId: null,
          amount: transaction.amount,
        });
      }
    }
    for (let i = 0; i < delivered.length; i++) {
      for (let j = i + 1; j < delivered.length; j++) {
        const a = delivered[i];
        const b = delivered[j];
        if (
          a.amount !== b.amount ||
          a.importedId === b.importedId ||
          daysBetween(a.date, b.date) > MAX_DAYS_APART ||
          !(
            isMarked(a) ||
            isMarked(b) ||
            a.entry?.isBooked === false ||
            b.entry?.isBooked === false
          ) ||
          !samePlace(a, b)
        ) {
          continue;
        }
        const outdated = outdatedOf(a, b, undelivered);
        if (!undone.has(undoKey.duplicate(outdated.id))) {
          suspects.set(outdated.id, {
            keptId: outdated === a ? b.id : a.id,
            amount: outdated.amount,
          });
        }
      }
    }
    if (suspects.size === 0 || suspects.size > MAX_SUSPECTS) {
      continue;
    }
    const picks = subsetsAddingTo(
      [...suspects].map(([id, suspect]) => ({ id, ...suspect })),
      check.difference,
    );
    // Two different ways to square the account prove neither.
    if (picks.length === 1) {
      for (const pick of picks[0]) {
        const transaction = ledger.get(pick.id);
        if (transaction) {
          remove(transaction, pick.keptId, null);
        }
      }
    }
  }

  // 4. What the import was unsure about and the balances did not single out
  // is a purchase of its own.
  const checked = new Set(
    checkAccounts(input, ledger).map(({ account }) => account),
  );
  for (const transaction of ledger.all()) {
    if (isMarked(transaction) && checked.has(transaction.account)) {
      const notes =
        transaction.notes
          ?.replace(BANK_SYNC_DOUBT_TAG, '')
          .replace(/\s+/g, ' ')
          .trim() || null;
      actions.push({ type: 'clearDoubt', id: transaction.id, notes });
      ledger.update(transaction.id, { notes });
    }
  }

  return actions;
}
