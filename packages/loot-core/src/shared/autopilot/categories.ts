import { isPixOnCreditDeposit } from './bank-entry';
import {
  bankHint,
  bankSuggestion,
  hintResolver,
  isBroadBankCategory,
  nameHint,
} from './category-hints';
import type { CategoryHint } from './category-hints';
import { daysBetween, printedText } from './ledger';
import type { Ledger } from './ledger';
import { isNameless } from './merchants';
import type { Place } from './places';
import type {
  AutopilotAction,
  AutopilotInput,
  AutopilotTransaction,
  CategoryReason,
  Confidence,
} from './types';
import { guessKey, undoKey } from './undo';

/**
 * A category for every entry, from the surest source to the least sure:
 * what the user answered, what this file has always done with the place, what
 * is known about the place, what the bank says it sells, and what its name
 * says. The last resort is a guess, applied so the month adds up and listed
 * for the user to look at when they feel like it.
 */

export type Decision = {
  category: string;
  reason: CategoryReason;
  confidence: Confidence;
};

/** How far back a habit is read. */
const RECENT = 6;
/** Places a bank category needs before the file's own use of it counts. */
const MIN_LEARNED = 3;
const MIN_LEARNED_SHARE = 0.8;

type Tally = Map<string, number>;

function top(
  tally: Tally,
): { id: string; share: number; count: number } | null {
  let total = 0;
  let best: [string, number] | null = null;
  for (const entry of tally) {
    total += entry[1];
    if (!best || entry[1] > best[1]) {
      best = entry;
    }
  }
  return best ? { id: best[0], share: best[1] / total, count: total } : null;
}

/** What this file has done so far, read once per plan. */
export type Habits = {
  byPlace: (key: string, isOutflow: boolean) => Decision | null;
  byBankCategory: (code: string, isOutflow: boolean) => string | null;
};

export function readHabits(
  ledger: Ledger,
  places: ReadonlyMap<string, Place>,
  generic: ReadonlySet<string>,
): Habits {
  const placeUses = new Map<
    string,
    Array<{ date: string; category: string }>
  >();
  const bankUses = new Map<string, Map<string, Set<string>>>();
  const side = (key: string, isOutflow: boolean) =>
    `${isOutflow ? '-' : '+'}${key}`;

  for (const transaction of ledger.all()) {
    const place = places.get(transaction.id);
    if (!place || transaction.category === null || transaction.isSplit) {
      continue;
    }
    const isOutflow = transaction.amount < 0;
    // "Pix sent" says how a shop was paid, not what it sells: it is a habit
    // for a person and no information about a business.
    if (generic.has(transaction.category) && place.isCompany) {
      continue;
    }
    if (!isNameless(place.key)) {
      const key = side(place.key, isOutflow);
      const uses = placeUses.get(key) ?? [];
      uses.push({ date: transaction.date, category: transaction.category });
      placeUses.set(key, uses);
    }
    const code = transaction.entry?.categoryId;
    if (code && !place.isPerson && !generic.has(transaction.category)) {
      const key = side(code, isOutflow);
      const uses = bankUses.get(key) ?? new Map<string, Set<string>>();
      const seen = uses.get(transaction.category) ?? new Set<string>();
      seen.add(place.key);
      uses.set(transaction.category, seen);
      bankUses.set(key, uses);
    }
  }
  for (const uses of placeUses.values()) {
    uses.sort((a, b) => b.date.localeCompare(a.date));
  }

  function habitOf(key: string): Decision | null {
    const uses = placeUses.get(key)?.slice(0, RECENT);
    if (!uses || uses.length === 0) {
      return null;
    }
    const [last, previous] = uses;
    // The last two agreeing is a habit, new or old: that is how a correction
    // made twice takes over from everything before it.
    if (previous && last.category === previous.category) {
      return {
        category: last.category,
        reason: 'history',
        confidence: 'certain',
      };
    }
    const tally: Tally = new Map();
    for (const { category } of uses) {
      tally.set(category, (tally.get(category) ?? 0) + 1);
    }
    const most = top(tally);
    return most && most.share >= 0.6
      ? {
          category: most.id,
          reason: 'history',
          confidence: most.count > 1 ? 'certain' : 'likely',
        }
      : { category: last.category, reason: 'history', confidence: 'likely' };
  }

  return {
    byPlace: (key, isOutflow) =>
      isNameless(key)
        ? null
        : (habitOf(side(key, isOutflow)) ??
          // Money back from a shop belongs where the purchase went.
          (isOutflow ? null : habitOf(side(key, true)))),
    byBankCategory: (code, isOutflow) => {
      if (isBroadBankCategory(code)) {
        return null;
      }
      const tally: Tally = new Map(
        [...(bankUses.get(side(code, isOutflow)) ?? [])].map(
          ([category, seen]) => [category, seen.size],
        ),
      );
      const most = top(tally);
      return most &&
        most.count >= MIN_LEARNED &&
        most.share >= MIN_LEARNED_SHARE
        ? most.id
        : null;
    },
  };
}

export type Decider = (
  transaction: AutopilotTransaction,
  place: Place,
) => Decision | null;

export function createDecider(
  input: AutopilotInput,
  habits: Habits,
  resolve: (hint: CategoryHint) => string | null,
): Decider {
  const kinds = new Map(
    input.categories.map(category => [category.id, category.isIncome]),
  );
  const alive = new Set(input.categories.map(category => category.id));
  const salary = resolve('salary');

  function from(
    hint: CategoryHint | null,
    reason: CategoryReason,
    confidence: Confidence,
  ): Decision | null {
    const category = hint === null ? null : resolve(hint);
    return category === null ? null : { category, reason, confidence };
  }

  return (transaction, place) => {
    const { entry } = transaction;
    const isOutflow = transaction.amount < 0;
    const code = entry?.categoryId ?? null;

    const answer = input.memory.answers[place.key];
    if (
      answer !== undefined &&
      alive.has(answer) &&
      !isNameless(place.key) &&
      // An answer about what a place sells says nothing about being paid by it.
      !(isOutflow && kinds.get(answer))
    ) {
      return { category: answer, reason: 'answer', confidence: 'certain' };
    }
    if (place.isBankLine) {
      return from(place.hint, 'merchant', 'certain');
    }
    if (code?.startsWith('0101') && !isOutflow) {
      return from('salary', 'bank', 'certain');
    }

    // Money back is filed where it had gone, so it is read as spending.
    const isSpending = isOutflow || place.isRefund;
    const habit = habits.byPlace(place.key, isSpending);
    // The employer also pays things that are not the salary, and the bank
    // tells them apart.
    if (habit && !(habit.category === salary && entry !== null)) {
      return input.memory.guesses[place.key] === habit.category
        ? { ...habit, confidence: 'guess' }
        : habit;
    }
    if (place.hint) {
      return from(place.hint, 'merchant', 'certain');
    }
    if (place.isPerson) {
      return from(isSpending ? 'pixOut' : 'pixIn', 'person', 'certain');
    }

    const learned =
      code === null ? null : habits.byBankCategory(code, isSpending);
    if (learned) {
      return { category: learned, reason: 'learned', confidence: 'likely' };
    }
    if (isSpending) {
      return (
        from(nameHint(place.words), 'words', 'likely') ??
        spendingOnly(from(bankHint(entry, true), 'bank', 'likely')) ??
        from(place.usually, 'merchant', 'likely') ??
        from(bankSuggestion(entry), 'bank', 'guess')
      );
    }
    if (entry === null) {
      return null;
    }
    const known = from(bankHint(entry, false), 'bank', 'likely');
    if (known && kinds.get(known.category)) {
      return known;
    }
    return entry.operationType === 'PIX' && !place.isCompany
      ? from('pixIn', 'bank', 'likely')
      : from('otherIncome', 'bank', 'likely');
  };

  function spendingOnly(decision: Decision | null): Decision | null {
    return decision && !kinds.get(decision.category) ? decision : null;
  }
}

export function planCategories(
  input: AutopilotInput,
  ledger: Ledger,
  places: ReadonlyMap<string, Place>,
): AutopilotAction[] {
  const actions: AutopilotAction[] = [];
  const { undone } = input.memory;
  const resolve = hintResolver(input.categories);
  const pixOut = resolve('pixOut');
  const pixIn = resolve('pixIn');
  const generic = new Set(
    [pixOut, pixIn].filter((id): id is string => id !== null),
  );
  const decide = createDecider(
    input,
    readHabits(ledger, places, generic),
    resolve,
  );

  function categorize(transaction: AutopilotTransaction, decision: Decision) {
    if (transaction.category === decision.category) {
      return;
    }
    const key = places.get(transaction.id)?.key ?? '';
    actions.push({
      type: 'categorize',
      id: transaction.id,
      previous: transaction.category,
      ...decision,
      guessKey: guessKey(key, transaction.id, !isNameless(key)),
    });
    ledger.update(transaction.id, { category: decision.category });
  }

  const canChange = (transaction: AutopilotTransaction) =>
    transaction.transferId === null &&
    !transaction.isSplit &&
    !transaction.isStartingBalance &&
    !transaction.isReconciled &&
    transaction.amount !== 0 &&
    !undone.has(undoKey.category(transaction.id));

  /** A business filed under "Pix sent" when what it sells is known. */
  function betterThanPix(
    transaction: AutopilotTransaction,
    place: Place,
  ): Decision | null {
    if (transaction.category !== pixOut || !place.isCompany) {
      return null;
    }
    const decision = decide(transaction, place);
    return decision && decision.confidence !== 'guess' ? decision : null;
  }

  for (const transaction of ledger.all()) {
    const place = places.get(transaction.id);
    if (!place || !canChange(transaction)) {
      continue;
    }
    const isDeposit = isPixOnCreditDeposit(printedText(transaction));
    const decision =
      transaction.category === null
        ? isDeposit
          ? null
          : decide(transaction, place)
        : betterThanPix(transaction, place);
    if (decision) {
      categorize(transaction, decision);
    }
  }

  // A Pix paid with the card goes through the account: the card lends the
  // money, the money leaves, and the purchase is on the card. The first two
  // cancel out, so they share whatever category the second one has.
  const settled = new Set<string>();
  for (const deposit of ledger.all()) {
    if (
      deposit.category !== null ||
      deposit.amount <= 0 ||
      !canChange(deposit) ||
      !isPixOnCreditDeposit(printedText(deposit))
    ) {
      continue;
    }
    const spent = ledger
      .all()
      .filter(
        other =>
          other.account === deposit.account &&
          other.amount === -deposit.amount &&
          other.transferId === null &&
          !settled.has(other.id) &&
          daysBetween(other.date, deposit.date) <= 1,
      )
      .sort(
        (a, b) =>
          daysBetween(a.date, deposit.date) - daysBetween(b.date, deposit.date),
      )[0];
    if (spent?.category) {
      settled.add(spent.id);
      categorize(deposit, {
        category: spent.category,
        reason: 'pixOnCredit',
        confidence: 'certain',
      });
    }
  }

  return actions;
}
