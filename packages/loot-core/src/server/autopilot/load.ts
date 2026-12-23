import * as db from '#server/db';
import { readBankEntry } from '#shared/autopilot/bank-entry';
import {
  AUTOPILOT_NOTE,
  readDifference,
  readIds,
  readLast,
  readRun,
} from '#shared/autopilot/journal';
import type { AutopilotRun, AutopilotStatus } from '#shared/autopilot/journal';
import type {
  AutopilotInput,
  AutopilotTransaction,
} from '#shared/autopilot/types';
import { lastKnownDay } from '#shared/bank-reads';
import { readCardDetails } from '#shared/card-details';
import type { CardDetails } from '#shared/card-details';
import * as monthUtils from '#shared/months';

/**
 * How far back the bank's own records are read. They are the bulk of the file
 * and only recent entries still have anything to settle; older ones keep
 * teaching categories through what they were filed under.
 */
const MONTHS_OF_RECORDS = 13;

/**
 * The id of the half of a payment written down in advance. Derived from the
 * other half, so two devices that write it before they talk to each other
 * write one entry, not two.
 */
export function expectedIdFor(outflowId: string): string {
  return `expected-${outflowId}`;
}

type TransactionRow = {
  id: string;
  account: string;
  date: number;
  amount: number;
  payee: string | null;
  category: string | null;
  notes: string | null;
  imported_id: string | null;
  imported_payee: string | null;
  transfer_id: string | null;
  cleared: 0 | 1;
  reconciled: 0 | 1;
  is_parent: 0 | 1;
  is_child: 0 | 1;
  parent_id: string | null;
  starting_balance_flag: 0 | 1;
  raw: string | null;
};

async function loadTransactions(): Promise<AutopilotTransaction[]> {
  const since = db.toDateRepr(
    monthUtils.firstDayOfMonth(
      monthUtils.subMonths(monthUtils.currentMonth(), MONTHS_OF_RECORDS),
    ),
  );
  const rows = await db.all<TransactionRow>(
    `SELECT id, account, date, amount, payee, category, notes, imported_id,
            imported_payee, transfer_id, cleared, reconciled, is_parent,
            is_child, parent_id, starting_balance_flag,
            CASE WHEN date >= ? THEN raw_synced_data END AS raw
       FROM v_transactions
      WHERE account IS NOT NULL`,
    [since],
  );
  const parents = new Map(
    rows.filter(row => row.is_parent).map(row => [row.id, row]),
  );

  return (
    rows
      // The parts of a split add up to it, and carry the categories.
      .filter(row => !row.is_parent)
      .map(row => {
        const parent = row.parent_id ? parents.get(row.parent_id) : undefined;
        return {
          id: row.id,
          account: row.account,
          date: db.fromDateRepr(row.date),
          amount: row.amount,
          payee: row.payee,
          category: row.category,
          notes: row.notes,
          importedId: row.imported_id ?? parent?.imported_id ?? null,
          importedPayee: row.imported_payee ?? parent?.imported_payee ?? null,
          transferId: row.transfer_id,
          isCleared: Boolean(row.cleared),
          isReconciled: Boolean(row.reconciled),
          isSplit: Boolean(row.is_child),
          isStartingBalance: Boolean(row.starting_balance_flag),
          entry: readBankEntry(row.raw),
        };
      })
  );
}

export type AutopilotFile = {
  input: AutopilotInput;
  cards: Record<string, CardDetails>;
  names: Record<string, string>;
  runs: AutopilotRun[];
  lastRun: AutopilotStatus['lastRun'];
};

export async function loadFile(): Promise<AutopilotFile> {
  const [accounts, categories, payees, transactions, reminders, notes] =
    await Promise.all([
      db.all<
        Pick<
          db.DbAccount,
          'id' | 'name' | 'offbudget' | 'closed' | 'balance_current'
        > & { account_sync_source: string | null; last_sync: string | null }
      >(
        `SELECT id, name, offbudget, closed, balance_current,
                account_sync_source, last_sync
           FROM accounts WHERE tombstone = 0`,
      ),
      db.all<{ id: string; name: string; is_income: 0 | 1; hidden: 0 | 1 }>(
        `SELECT c.id, c.name, c.is_income, (c.hidden OR g.hidden) AS hidden
           FROM categories c
           JOIN category_groups g ON g.id = c.cat_group
          WHERE c.tombstone = 0 AND g.tombstone = 0`,
      ),
      db.getPayees(),
      loadTransactions(),
      db.all<{
        id: string;
        name: string | null;
        _account: string | null;
        next_date: number;
        last_answered: number | null;
      }>(
        `SELECT s.id, s.name, s._account, s.next_date,
                (SELECT MAX(t.date) FROM v_transactions t
                  WHERE t.schedule = s.id) AS last_answered
           FROM v_schedules s
          WHERE s.completed = 0 AND s.tombstone = 0 AND s.next_date IS NOT NULL`,
      ),
      db.all<{ id: string; note: string | null }>(
        'SELECT id, note FROM notes WHERE id LIKE ? AND note IS NOT NULL',
        [`${AUTOPILOT_NOTE}%`],
      ),
    ]);

  const answers: Record<string, string> = {};
  const guesses: Record<string, string> = {};
  const undone = new Set<string>();
  const differences: Record<string, { amount: number; since: string }> = {};
  const undelivered = new Set<string>();
  const cards: Record<string, CardDetails> = {};
  const names: Record<string, string> = {};
  const runs: AutopilotRun[] = [];
  let lastRun: AutopilotStatus['lastRun'] = null;

  for (const { id, note } of notes) {
    if (!note) {
      continue;
    }
    const [, kind, ...rest] = id.split(':');
    const key = rest.join(':');
    if (kind === 'answer') {
      answers[key] = note;
    } else if (kind === 'guess') {
      guesses[key] = note;
    } else if (kind === 'undone') {
      undone.add(key);
    } else if (kind === 'difference') {
      const difference = readDifference(note);
      if (difference) {
        differences[key] = difference;
      }
    } else if (kind === 'undelivered') {
      for (const transactionId of readIds(note)) {
        undelivered.add(transactionId);
      }
    } else if (kind === 'card') {
      const card = readCardDetails(note);
      if (card) {
        cards[key] = card;
      }
    } else if (kind === 'name') {
      names[key] = note;
    } else if (kind === 'run') {
      const run = readRun(note);
      if (run) {
        runs.push(run);
      }
    } else if (kind === 'last') {
      lastRun = readLast(note);
    }
  }
  runs.sort((a, b) => b.at.localeCompare(a.at));

  const today = monthUtils.currentDay();
  return {
    input: {
      today,
      accounts: accounts.map(account => ({
        id: account.id,
        name: account.name,
        isOffBudget: Boolean(account.offbudget),
        isClosed: Boolean(account.closed),
        bankBalance: account.account_sync_source
          ? (account.balance_current ?? null)
          : null,
        knownUntil: lastKnownDay(
          account.account_sync_source ? account.last_sync : null,
          today,
        ),
      })),
      categories: categories.map(category => ({
        id: category.id,
        name: category.name,
        isIncome: Boolean(category.is_income),
        isHidden: Boolean(category.hidden),
      })),
      payees: payees.map(payee => ({
        id: payee.id,
        name: payee.name ?? '',
        transferAccount: payee.transfer_acct ?? null,
      })),
      transactions,
      reminders: reminders.map(reminder => ({
        id: reminder.id,
        name: reminder.name,
        account: reminder._account,
        nextDate: db.fromDateRepr(reminder.next_date),
        lastAnswered:
          reminder.last_answered === null
            ? null
            : db.fromDateRepr(reminder.last_answered),
      })),
      memory: { answers, guesses, undone, differences, undelivered },
      expectedIdFor,
    },
    cards,
    names,
    runs,
    lastRun,
  };
}
