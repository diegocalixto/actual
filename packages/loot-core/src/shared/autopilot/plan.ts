import * as monthUtils from '#shared/months';

import { planCategories } from './categories';
import { bankSuggestion, hintResolver } from './category-hints';
import { checkAccounts, planDuplicates } from './duplicates';
import { createLedger, daysBetween } from './ledger';
import type { Ledger } from './ledger';
import { isNameless } from './merchants';
import { planPayees } from './payees';
import { readPlaces } from './places';
import type { Place } from './places';
import { planTransfers } from './transfers';
import type {
  AccountCheck,
  AutopilotAction,
  AutopilotInput,
  AutopilotPlan,
  AutopilotQuestion,
  AutopilotTransaction,
} from './types';
import { guessKey, undoKey } from './undo';

/**
 * Everything the autopilot would do to a file, decided without touching it.
 *
 * The order matters: what is a transfer is not spending, what is repeated is
 * not a transfer waiting for its pair, and a place is only recognized once
 * its spellings agree.
 */
export function planAutopilot(input: AutopilotInput): AutopilotPlan {
  const ledger = createLedger(input);

  const actions: AutopilotAction[] = [
    ...planTransfers(input, ledger),
    ...planDuplicates(input, ledger),
  ];

  const payeeNames = new Map(input.payees.map(payee => [payee.id, payee.name]));
  const places = readPlaces(ledger, payeeNames);
  actions.push(...planPayees(input, ledger, places));

  const categorized = planCategories(input, ledger, places);
  actions.push(...categorized);

  const checks = checkAccounts(input, ledger);
  actions.push(...planOpenings(input, ledger, checks));
  actions.push(...retireReminders(input));

  return {
    actions,
    questions: listQuestions(input, ledger, places, categorized),
    checks: checkAccounts(input, ledger),
    cardIds: input.accounts
      .filter(({ id }) => ledger.isCard(id))
      .map(({ id }) => id),
  };
}

/** A difference that has not moved for this long is history, not timing. */
const DAYS_TO_SETTLE = 3;
/** Yields and rounding the bank lists a day or two later. */
export const CHECK_TOLERANCE = 100;
/** Anything bigger is for the user to see before it is written off. */
const MAX_WRITE_OFF = 10_000;

/**
 * An account that is off by the same small amount for days started from the
 * wrong opening balance: no entry will ever explain it.
 */
function planOpenings(
  input: AutopilotInput,
  ledger: Ledger,
  checks: readonly AccountCheck[],
): AutopilotAction[] {
  const actions: AutopilotAction[] = [];
  for (const { account, difference } of checks) {
    const seen = input.memory.differences[account];
    if (
      Math.abs(difference) < CHECK_TOLERANCE ||
      Math.abs(difference) > MAX_WRITE_OFF ||
      seen?.amount !== difference ||
      daysBetween(seen.since, input.today) < DAYS_TO_SETTLE ||
      input.memory.undone.has(undoKey.opening(account))
    ) {
      continue;
    }
    const opening = ledger
      .all()
      .find(
        transaction =>
          transaction.account === account && transaction.isStartingBalance,
      );
    if (opening?.isReconciled) {
      continue;
    }
    actions.push({
      type: 'adjustOpening',
      account,
      openingId: opening?.id ?? null,
      amount: -difference,
    });
    if (opening) {
      ledger.update(opening.id, { amount: opening.amount - difference });
    }
  }
  return actions;
}

/** After this many days without coming a charge is not late, it is over. */
const DAYS_TO_RETIRE = 12;
/** A charge this much ahead of its day is still that day's. */
const DAYS_EARLY = 5;

/**
 * A reminder nobody answers says "overdue" at the top of the account for ever.
 * The bank lists every charge of a linked account, so one that is this late
 * was cancelled, or its price or date changed; either way what is charged now
 * is read off the entries, and the reminder has nothing left to remind of.
 *
 * Its next day moves on when the app gets to it, which can be after this: one
 * answered since then is not late, only not updated yet.
 */
function retireReminders(input: AutopilotInput): AutopilotAction[] {
  const linked = new Set(
    input.accounts
      .filter(({ bankBalance }) => bankBalance !== null)
      .map(({ id }) => id),
  );
  return input.reminders
    .filter(
      ({ id, account, nextDate, lastAnswered }) =>
        account !== null &&
        linked.has(account) &&
        monthUtils.addDays(nextDate, DAYS_TO_RETIRE) < input.today &&
        (lastAnswered === null ||
          lastAnswered < monthUtils.subDays(nextDate, DAYS_EARLY)) &&
        !input.memory.undone.has(undoKey.reminder(id)),
    )
    .map(({ id, name, nextDate }) => ({
      type: 'retireReminder',
      id,
      name,
      date: nextDate,
    }));
}

/** What is left for the user: one line per place, the biggest first. */
function listQuestions(
  input: AutopilotInput,
  ledger: Ledger,
  places: ReadonlyMap<string, Place>,
  categorized: readonly AutopilotAction[],
): AutopilotQuestion[] {
  const guessed = new Set(
    categorized.flatMap(action =>
      action.type === 'categorize' && action.confidence === 'guess'
        ? [action.id]
        : [],
    ),
  );
  const { answers, guesses } = input.memory;
  const isGuess = (transaction: AutopilotTransaction, place: Place) => {
    const hasName = !isNameless(place.key);
    return (
      guessed.has(transaction.id) ||
      (!(hasName && answers[place.key] !== undefined) &&
        transaction.category !== null &&
        guesses[guessKey(place.key, transaction.id, hasName)] ===
          transaction.category)
    );
  };
  const resolve = hintResolver(input.categories);
  const questions = new Map<string, AutopilotQuestion>();

  for (const transaction of ledger.all()) {
    const place = places.get(transaction.id);
    if (
      !place ||
      transaction.isSplit ||
      transaction.isStartingBalance ||
      transaction.amount === 0 ||
      (transaction.category !== null && !isGuess(transaction, place))
    ) {
      continue;
    }
    const key = `${transaction.amount < 0 ? '' : '+'}${place.key}`;
    const question = questions.get(key);
    if (question) {
      question.transactionIds.push(transaction.id);
      question.count += 1;
      question.total += transaction.amount;
      if (transaction.date > question.lastDate) {
        question.lastDate = transaction.date;
      }
      continue;
    }
    const hint = bankSuggestion(transaction.entry);
    questions.set(key, {
      key: place.key,
      name: isNameless(place.key) ? null : place.name,
      transactionIds: [transaction.id],
      count: 1,
      total: transaction.amount,
      lastDate: transaction.date,
      suggestion:
        transaction.category ?? (hint === null ? null : resolve(hint)),
      isApplied: transaction.category !== null,
    });
  }

  return [...questions.values()].sort(
    (a, b) =>
      Number(a.isApplied) - Number(b.isApplied) ||
      Math.abs(b.total) - Math.abs(a.total),
  );
}
