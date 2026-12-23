import * as monthUtils from '#shared/months';

import {
  isCardPayment,
  isPixOnCreditDeposit,
  isSamePersonTransfer,
  isTransferLike,
} from './bank-entry';
import { daysBetween, printedText } from './ledger';
import type { Ledger } from './ledger';
import { plain } from './text';
import type {
  AutopilotAction,
  AutopilotInput,
  AutopilotTransaction,
} from './types';
import { readUndoneLink, undoKey } from './undo';

/**
 * Money that only changed pockets.
 *
 * A transfer between the file's own accounts arrives as two unrelated
 * entries, one per bank. Left apart, the outflow reads as spending and the
 * inflow as income, and a card bill counts every purchase on it twice. The
 * banks give enough to join them: the same person on both ends, or a bill
 * paid, for the same amount within days.
 */

/** Weekends and bank holidays hold a posting back; nothing holds it longer. */
const MAX_DAYS_APART = 5;
/** How long a card may take to list a payment before it stops being "on its way". */
const MAX_DAYS_IN_TRANSIT = 15;
/** How late the card's own record of an expected payment is still recognized. */
const MAX_DAYS_TO_SETTLE = 25;

type Side = 'payment' | 'own' | 'possible' | 'other';

/** What an entry looks like as one half of a transfer. */
function sideOf(
  transaction: AutopilotTransaction,
  ownDocuments: ReadonlySet<string>,
): Side {
  const { entry } = transaction;
  const text = printedText(transaction);
  if (isPixOnCreditDeposit(text)) {
    return 'other';
  }
  if (isCardPayment(entry, text)) {
    return 'payment';
  }
  if (isSamePersonTransfer(entry)) {
    return 'own';
  }
  if (!isTransferLike(entry) || entry === null) {
    return 'other';
  }
  const counterparty = transaction.amount < 0 ? entry.receiver : entry.payer;
  if (!counterparty?.document) {
    return 'possible';
  }
  return ownDocuments.has(counterparty.document) ? 'own' : 'other';
}

/** The holder's own documents: whoever sends the outflows and gets the inflows. */
export function ownDocuments(
  transactions: readonly AutopilotTransaction[],
): Set<string> {
  const seen = new Map<string, number>();
  for (const { entry, amount } of transactions) {
    const own = amount < 0 ? entry?.payer : entry?.receiver;
    if (own?.document) {
      seen.set(own.document, (seen.get(own.document) ?? 0) + 1);
    }
  }
  const most = Math.max(0, ...seen.values());
  // A joint account shows two holders; a stray record shows a stranger once.
  return new Set(
    [...seen].filter(([, count]) => count >= most / 4).map(([id]) => id),
  );
}

function isOpen(transaction: AutopilotTransaction): boolean {
  return (
    transaction.transferId === null &&
    !transaction.isSplit &&
    !transaction.isStartingBalance &&
    !transaction.isReconciled &&
    transaction.amount !== 0
  );
}

export function planTransfers(
  input: AutopilotInput,
  ledger: Ledger,
): AutopilotAction[] {
  const actions: AutopilotAction[] = [];
  const own = ownDocuments(ledger.all());
  const { undone } = input.memory;
  const apart = new Set([...undone].flatMap(readUndoneLink));

  function link(outflow: AutopilotTransaction, inflow: AutopilotTransaction) {
    ledger.update(outflow.id, { transferId: inflow.id, category: null });
    ledger.update(inflow.id, { transferId: outflow.id, category: null });
  }

  // 1. The card listed a payment that had been written down in advance.
  for (const expected of ledger.all()) {
    if (
      expected.importedId !== null ||
      expected.transferId === null ||
      expected.amount <= 0 ||
      !ledger.isCard(expected.account)
    ) {
      continue;
    }
    const outflow = ledger.get(expected.transferId);
    if (!outflow || outflow.importedId === null) {
      continue;
    }
    const listed = ledger
      .all()
      .filter(
        other =>
          other.id !== expected.id &&
          isOpen(other) &&
          other.importedId !== null &&
          other.account === expected.account &&
          other.amount === expected.amount &&
          daysBetween(other.date, expected.date) <= MAX_DAYS_TO_SETTLE &&
          sideOf(other, own) === 'payment',
      )
      .sort(
        (a, b) =>
          daysBetween(a.date, expected.date) -
          daysBetween(b.date, expected.date),
      )[0];
    if (listed) {
      actions.push({
        type: 'settle',
        expectedId: expected.id,
        outflowId: outflow.id,
        inflowId: listed.id,
      });
      ledger.remove(expected.id);
      link(outflow, listed);
    }
  }

  // 2. Both halves are here: join them, the surest and closest pairs first.
  const open = ledger.all().filter(isOpen);
  const inflows = new Map<number, AutopilotTransaction[]>();
  for (const transaction of open) {
    if (transaction.amount > 0) {
      const same = inflows.get(transaction.amount) ?? [];
      same.push(transaction);
      inflows.set(transaction.amount, same);
    }
  }

  const pairs: Array<{
    outflow: AutopilotTransaction;
    inflow: AutopilotTransaction;
    isPayment: boolean;
    cost: number;
  }> = [];
  for (const outflow of open) {
    if (outflow.amount >= 0) {
      continue;
    }
    const out = sideOf(outflow, own);
    if (out === 'other') {
      continue;
    }
    for (const inflow of inflows.get(-outflow.amount) ?? []) {
      const days = daysBetween(outflow.date, inflow.date);
      if (inflow.account === outflow.account || days > MAX_DAYS_APART) {
        continue;
      }
      const back = sideOf(inflow, own);
      if (back === 'other' || (out === 'possible' && back === 'possible')) {
        continue;
      }
      const isPayment = out === 'payment' || back === 'payment';
      // A bill is paid from an account to a card; anything else is between
      // two accounts.
      if (
        ledger.isCard(outflow.account) ||
        ledger.isCard(inflow.account) !== isPayment
      ) {
        continue;
      }
      // Taking a pair apart says neither half is a transfer, so neither goes
      // looking for another partner.
      if (apart.has(outflow.id) || apart.has(inflow.id)) {
        continue;
      }
      pairs.push({
        outflow,
        inflow,
        isPayment,
        cost:
          days * 4 +
          (out === back ? 0 : 3) +
          // The card's own record of the payment, against a second line about it.
          (isPayment && !inflow.entry?.isBooked ? 2 : 0) +
          (isPayment && inflow.entry?.categoryId !== '05100000' ? 1 : 0),
      });
    }
  }
  pairs.sort(
    (a, b) =>
      a.cost - b.cost ||
      a.outflow.date.localeCompare(b.outflow.date) ||
      a.outflow.id.localeCompare(b.outflow.id) ||
      a.inflow.id.localeCompare(b.inflow.id),
  );
  const taken = new Set<string>();
  for (const { outflow, inflow, isPayment } of pairs) {
    if (taken.has(outflow.id) || taken.has(inflow.id)) {
      continue;
    }
    taken.add(outflow.id);
    taken.add(inflow.id);
    actions.push({
      type: 'link',
      outflowId: outflow.id,
      inflowId: inflow.id,
      isCardPayment: isPayment,
      amount: inflow.amount,
    });
    link(outflow, inflow);
  }

  // 3. A bill paid that the card has not listed yet.
  for (const outflow of ledger.all()) {
    if (
      !isOpen(outflow) ||
      outflow.amount >= 0 ||
      outflow.importedId === null ||
      ledger.isCard(outflow.account) ||
      sideOf(outflow, own) !== 'payment' ||
      apart.has(outflow.id) ||
      undone.has(undoKey.expect(outflow.id))
    ) {
      continue;
    }
    const card = cardPaidFrom(outflow.account, input, ledger);
    if (
      card === null ||
      outflow.date <
        monthUtils.subDays(ledger.knownUntil(card), MAX_DAYS_IN_TRANSIT)
    ) {
      continue;
    }
    const inflowId = input.expectedIdFor(outflow.id);
    actions.push({
      type: 'expect',
      outflowId: outflow.id,
      inflowId,
      account: card,
      date: outflow.date,
      amount: -outflow.amount,
    });
    ledger.add({
      ...outflow,
      id: inflowId,
      account: card,
      amount: -outflow.amount,
      category: null,
      importedId: null,
      isCleared: false,
      entry: null,
    });
    const inflow = ledger.get(inflowId);
    if (inflow) {
      link(outflow, inflow);
    }
  }

  return actions;
}

/**
 * The card a bank account pays: the one it has always paid, else the only one
 * whose name says the same bank, else the only one there is.
 */
function cardPaidFrom(
  accountId: string,
  input: AutopilotInput,
  ledger: Ledger,
): string | null {
  const paid = new Map<string, number>();
  for (const transaction of ledger.all()) {
    if (
      transaction.account !== accountId ||
      transaction.amount >= 0 ||
      transaction.transferId === null
    ) {
      continue;
    }
    const other = ledger.get(transaction.transferId);
    if (other && ledger.isCard(other.account)) {
      paid.set(other.account, (paid.get(other.account) ?? 0) + 1);
    }
  }
  if (paid.size > 0) {
    return [...paid].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0][0];
  }

  const cards = input.accounts.filter(
    account =>
      !account.isClosed && !account.isOffBudget && ledger.isCard(account.id),
  );
  const bankOf = (name: string) => plain(name).split(' ')[0];
  const source = input.accounts.find(account => account.id === accountId);
  const sameBank = cards.filter(
    card => source && bankOf(card.name) === bankOf(source.name),
  );
  if (sameBank.length === 1) {
    return sameBank[0].id;
  }
  return cards.length === 1 ? cards[0].id : null;
}
