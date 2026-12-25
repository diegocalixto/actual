import { createApp } from '#server/app';
import * as db from '#server/db';
import { mutator } from '#server/mutators';
import { batchMessages } from '#server/sync';
import { undoable } from '#server/undo';
import { noteId } from '#shared/autopilot/journal';
import type {
  AutopilotCounts,
  AutopilotLogItem,
  AutopilotRun,
  AutopilotStatus,
  AutopilotTrigger,
} from '#shared/autopilot/journal';
import { planAutopilot } from '#shared/autopilot/plan';
import { undoKey } from '#shared/autopilot/undo';

import { applyPlan, countPlan, MAX_RUNS, saveNote } from './apply';
import { loadFile } from './load';

export type AutopilotHandlers = {
  'autopilot-run': typeof runAutopilot;
  'autopilot-status': typeof getStatus;
  'autopilot-answer': typeof answerQuestion;
  'autopilot-undo': typeof undoItem;
};

export const app = createApp<AutopilotHandlers>();
// Not undoable: what it did is taken back item by item, on its own page, and
// the user's undo must not reach a change they never made.
app.method('autopilot-run', mutator(runAutopilot));
app.method('autopilot-status', getStatus);
app.method('autopilot-answer', mutator(undoable(answerQuestion)));
app.method('autopilot-undo', mutator(undoItem));

async function runAutopilot({
  trigger = 'app',
}: {
  trigger?: AutopilotTrigger;
} = {}): Promise<AutopilotCounts> {
  const { input, runs } = await loadFile();
  const plan = planAutopilot(input);
  await applyPlan(plan, input, { at: new Date().toISOString(), trigger });

  const old = runs.slice(MAX_RUNS - 1);
  if (old.length > 0) {
    await batchMessages(async () => {
      for (const { at } of old) {
        await saveNote(noteId.run(at), null);
      }
    });
  }
  return countPlan(plan);
}

async function getStatus(): Promise<AutopilotStatus> {
  const { input, cards, names, runs, lastRun } = await loadFile();
  const { questions, checks, cardIds, actions } = planAutopilot(input);
  return {
    questions,
    checks,
    cardIds,
    cards,
    names,
    // Only a file that banks feed is looked after without being asked.
    isPending:
      actions.length > 0 &&
      input.accounts.some(({ bankBalance }) => bankBalance !== null),
    lastRun,
    runs,
  };
}

/**
 * Files every entry of a place under a category, now and from here on. The
 * same answer for a guess already applied just confirms it.
 */
async function answerQuestion({
  key,
  isPlace,
  category,
  transactionIds,
}: {
  key: string;
  /** Whether the name is worth remembering, i.e. the bank named someone. */
  isPlace: boolean;
  category: string;
  transactionIds: string[];
}): Promise<void> {
  await batchMessages(async () => {
    for (const id of transactionIds) {
      await db.updateTransaction({ id, category });
    }
    if (isPlace) {
      await saveNote(noteId.answer(key), category);
      await saveNote(noteId.guess(key), null);
    } else {
      for (const id of transactionIds) {
        await saveNote(noteId.guess(`tx:${id}`), null);
      }
    }
  });
}

/** Takes one action back, for good. */
async function undoItem({
  at,
  index,
}: Pick<AutopilotRun, 'at'> & { index: number }): Promise<boolean> {
  const { runs } = await loadFile();
  const run = runs.find(candidate => candidate.at === at);
  const item = run?.items[index];
  if (!run || !item || item.type === 'payees' || item.undone) {
    return false;
  }

  await batchMessages(async () => {
    await restore(item);
    const items: AutopilotLogItem[] = run.items.map((other, i) =>
      i === index && other.type !== 'payees'
        ? { ...other, undone: true }
        : other,
    );
    await saveNote(noteId.run(at), JSON.stringify({ ...run, items }));
  });
  return true;
}

async function restore(item: Exclude<AutopilotLogItem, { type: 'payees' }>) {
  switch (item.type) {
    case 'link':
      await db.updateTransaction({
        id: item.outflowId,
        transfer_id: null,
        ...item.before.outflow,
      });
      await db.updateTransaction({
        id: item.inflowId,
        transfer_id: null,
        ...item.before.inflow,
      });
      await saveNote(
        noteId.undone(undoKey.link(item.outflowId, item.inflowId)),
        '1',
      );
      break;

    case 'expect':
      await db.deleteTransaction({ id: item.inflowId });
      await db.updateTransaction({
        id: item.outflowId,
        transfer_id: null,
        ...item.before.outflow,
      });
      await saveNote(noteId.undone(undoKey.expect(item.outflowId)), '1');
      break;

    case 'removeDuplicate': {
      await db.updateTransaction({ id: item.id, tombstone: false });
      await addTo(item.openingId, -item.amount);
      await saveNote(noteId.undone(undoKey.duplicate(item.id)), '1');
      break;
    }

    case 'categorize':
      await db.updateTransaction({ id: item.id, category: item.previous });
      await saveNote(noteId.undone(undoKey.category(item.id)), '1');
      break;

    case 'adjustOpening':
      if (item.isNew) {
        await db.deleteTransaction({ id: item.openingId });
      } else {
        await addTo(item.openingId, -item.amount);
      }
      await saveNote(noteId.undone(undoKey.opening(item.account)), '1');
      break;

    case 'retireReminder':
      await db.updateWithSchema('schedules', { id: item.id, completed: false });
      await saveNote(noteId.undone(undoKey.reminder(item.id)), '1');
      break;

    default:
      item satisfies never;
  }
}

async function addTo(transactionId: string | null, amount: number) {
  if (transactionId === null) {
    return;
  }
  const transaction = await db.getTransaction(transactionId);
  if (transaction) {
    await db.updateTransaction({
      id: transactionId,
      amount: transaction.amount + amount,
    });
  }
}
