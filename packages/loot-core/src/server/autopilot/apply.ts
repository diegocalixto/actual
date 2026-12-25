import { v4 as uuidv4 } from 'uuid';

import { getStartingBalancePayee } from '#server/accounts/payees';
import * as db from '#server/db';
import { batchMessages } from '#server/sync';
import { noteId } from '#shared/autopilot/journal';
import type {
  AutopilotCounts,
  AutopilotLogItem,
  AutopilotRun,
  AutopilotTrigger,
} from '#shared/autopilot/journal';
import type {
  AutopilotInput,
  AutopilotPlan,
  AutopilotTransaction,
} from '#shared/autopilot/types';

/** Runs kept for the user to look back on. */
export const MAX_RUNS = 40;

export async function saveNote(id: string, note: string | null) {
  await db.update('notes', { id, note });
}

export function countPlan(plan: AutopilotPlan): AutopilotCounts {
  const count = (type: AutopilotPlan['actions'][number]['type']) =>
    plan.actions.filter(action => action.type === type).length;
  return {
    linked: count('link'),
    expected: count('expect'),
    settled: count('settle'),
    duplicates: count('removeDuplicate'),
    categorized: count('categorize'),
    named: count('payee'),
    openings: count('adjustOpening'),
    reminders: count('retireReminder'),
    questions: plan.questions.length,
  };
}

/**
 * Writes a plan to the file, and what it did to the journal.
 *
 * One batch: every device gets the whole of it or none, and the budget is
 * worked out once.
 */
export async function applyPlan(
  plan: AutopilotPlan,
  input: AutopilotInput,
  { at, trigger }: { at: string; trigger: AutopilotTrigger },
): Promise<AutopilotRun> {
  const transactions = new Map<string, AutopilotTransaction>(
    input.transactions.map(transaction => [transaction.id, transaction]),
  );
  const payeeNames = new Map(input.payees.map(payee => [payee.id, payee.name]));
  const transferPayees = new Map(
    input.payees.flatMap(payee =>
      payee.transferAccount ? [[payee.transferAccount, payee.id]] : [],
    ),
  );
  const items: AutopilotLogItem[] = [];
  const today = input.today;

  const before = (id: string) => {
    const transaction = transactions.get(id);
    return {
      payee: transaction?.payee ?? null,
      category: transaction?.category ?? null,
    };
  };

  async function linkHalves(
    outflow: { id: string; account: string },
    inflow: { id: string; account: string },
  ) {
    await db.updateTransaction({
      id: outflow.id,
      payee: transferPayees.get(inflow.account) ?? null,
      transfer_id: inflow.id,
      category: null,
    });
    await db.updateTransaction({
      id: inflow.id,
      payee: transferPayees.get(outflow.account) ?? null,
      transfer_id: outflow.id,
      category: null,
    });
  }

  await batchMessages(async () => {
    for (const action of plan.actions) {
      switch (action.type) {
        case 'link': {
          const outflow = transactions.get(action.outflowId);
          const inflow = transactions.get(action.inflowId);
          if (!outflow || !inflow) {
            break;
          }
          await linkHalves(outflow, inflow);
          items.push({
            type: 'link',
            outflowId: outflow.id,
            inflowId: inflow.id,
            from: outflow.account,
            to: inflow.account,
            date: outflow.date,
            isCardPayment: action.isCardPayment,
            amount: action.amount,
            before: { outflow: before(outflow.id), inflow: before(inflow.id) },
          });
          break;
        }

        case 'expect': {
          const outflow = transactions.get(action.outflowId);
          if (!outflow) {
            break;
          }
          await db.insertTransaction({
            id: action.inflowId,
            account: action.account,
            date: action.date,
            amount: action.amount,
            payee: transferPayees.get(outflow.account) ?? null,
            transfer_id: outflow.id,
            category: null,
            cleared: false,
            // An earlier one, taken back and wanted again, comes back to life.
            tombstone: false,
          });
          await db.updateTransaction({
            id: outflow.id,
            payee: transferPayees.get(action.account) ?? null,
            transfer_id: action.inflowId,
            category: null,
          });
          items.push({
            type: 'expect',
            outflowId: outflow.id,
            inflowId: action.inflowId,
            account: action.account,
            date: action.date,
            amount: action.amount,
            before: { outflow: before(outflow.id) },
          });
          break;
        }

        case 'settle': {
          const outflow = transactions.get(action.outflowId);
          const inflow = transactions.get(action.inflowId);
          if (!outflow || !inflow) {
            break;
          }
          await db.deleteTransaction({ id: action.expectedId });
          await linkHalves(outflow, inflow);
          break;
        }

        case 'removeDuplicate': {
          const transaction = transactions.get(action.id);
          if (!transaction) {
            break;
          }
          await db.deleteTransaction({ id: action.id });
          const opening = action.openingId
            ? transactions.get(action.openingId)
            : undefined;
          if (opening) {
            await db.updateTransaction({
              id: opening.id,
              amount: opening.amount + action.amount,
            });
          }
          items.push({
            type: 'removeDuplicate',
            id: action.id,
            account: action.account,
            date: transaction.date,
            name:
              transaction.importedPayee ??
              (transaction.payee ? payeeNames.get(transaction.payee) : null) ??
              '',
            amount: action.amount,
            openingId: opening?.id ?? null,
            ...(action.keptId === null ? { isWithdrawn: true } : {}),
          });
          break;
        }

        case 'clearDoubt':
          await db.updateTransaction({ id: action.id, notes: action.notes });
          break;

        case 'payee': {
          const merged = new Set(action.mergedIds);
          let target = action.payeeId;
          if (target === null) {
            target = uuidv4();
            await db.insertPayee({ id: target, name: action.name });
          } else if (action.isRenamed) {
            await db.updatePayee({ id: target, name: action.name });
          }
          for (const id of action.transactionIds) {
            // The merge below carries along everything of a merged payee.
            const payee = transactions.get(id)?.payee;
            if (!payee || !merged.has(payee)) {
              await db.updateTransaction({ id, payee: target });
            }
          }
          await mergeInto(target, action.mergedIds);
          break;
        }

        case 'categorize':
          await db.updateTransaction({
            id: action.id,
            category: action.category,
          });
          items.push({
            type: 'categorize',
            id: action.id,
            category: action.category,
            previous: action.previous,
            reason: action.reason,
            confidence: action.confidence,
          });
          if (action.confidence === 'guess') {
            await saveNote(noteId.guess(action.guessKey), action.category);
          }
          break;

        case 'adjustOpening': {
          const opening = action.openingId
            ? transactions.get(action.openingId)
            : undefined;
          const openingId = opening?.id ?? uuidv4();
          if (opening) {
            // Read again: giving a repeated entry back may have moved it.
            const current = await db.getTransaction(opening.id);
            const amount = plan.actions.reduce(
              (sum, other) =>
                other.type === 'removeDuplicate' &&
                other.openingId === opening.id
                  ? sum + other.amount
                  : sum,
              current?.amount ?? opening.amount,
            );
            await db.updateTransaction({
              id: opening.id,
              amount: amount + action.amount,
            });
          } else {
            const payee = await getStartingBalancePayee();
            await db.insertTransaction({
              id: openingId,
              account: action.account,
              date: firstDate(input, action.account) ?? today,
              amount: action.amount,
              payee: payee.id,
              category: payee.category,
              cleared: true,
              starting_balance_flag: true,
            });
          }
          items.push({
            type: 'adjustOpening',
            account: action.account,
            openingId,
            amount: action.amount,
            isNew: !opening,
          });
          break;
        }

        case 'retireReminder':
          await db.updateWithSchema('schedules', {
            id: action.id,
            completed: true,
          });
          items.push({
            type: 'retireReminder',
            id: action.id,
            name: action.name,
            date: action.date,
          });
          break;

        default:
          action satisfies never;
      }
    }

    const named = plan.actions.filter(action => action.type === 'payee').length;
    if (named > 0) {
      items.push({ type: 'payees', count: named });
    }

    await rememberDifferences(plan, input);
    await saveNote(noteId.last, JSON.stringify({ at, trigger }));
    if (items.length > 0) {
      await saveNote(noteId.run(at), JSON.stringify({ at, trigger, items }));
    }
  });

  return { at, trigger, items };
}

/**
 * `db.mergePayees`, minus its read of the whole payee table on every call: a
 * first run merges a hundred of them.
 */
async function mergeInto(target: string, ids: readonly string[]) {
  for (const id of ids) {
    const mappings = await db.all<Pick<db.DbPayeeMapping, 'id'>>(
      'SELECT id FROM payee_mapping WHERE targetId = ?',
      [id],
    );
    for (const mapping of mappings) {
      await db.update('payee_mapping', { id: mapping.id, targetId: target });
    }
    await db.update('payee_mapping', { id, targetId: target });
    await db.delete_('payees', id);
  }
}

function firstDate(input: AutopilotInput, account: string): string | null {
  let first: string | null = null;
  for (const transaction of input.transactions) {
    if (
      transaction.account === account &&
      (first === null || transaction.date < first)
    ) {
      first = transaction.date;
    }
  }
  return first;
}

/** Since when each account has been off by the amount it is off by now. */
async function rememberDifferences(plan: AutopilotPlan, input: AutopilotInput) {
  const knownUntil = new Map(
    input.accounts.map(account => [account.id, account.knownUntil]),
  );
  for (const { account, difference } of plan.checks) {
    const seen = input.memory.differences[account];
    if (seen?.amount === difference) {
      continue;
    }
    await saveNote(
      noteId.difference(account),
      JSON.stringify({
        amount: difference,
        since: knownUntil.get(account) ?? input.today,
      }),
    );
  }
}
