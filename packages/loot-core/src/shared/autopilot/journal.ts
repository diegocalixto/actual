import type { CardDetails } from '#shared/card-details';

import type {
  AccountCheck,
  AutopilotQuestion,
  CategoryReason,
  Confidence,
} from './types';

/**
 * What the autopilot writes down about itself, in the notes table: notes
 * reach every device with the rest of the file, need no table of their own,
 * and a budget opened in a version without the autopilot simply ignores them.
 */

export const AUTOPILOT_NOTE = 'autopilot:';

export const noteId = {
  run: (at: string) => `${AUTOPILOT_NOTE}run:${at}`,
  last: `${AUTOPILOT_NOTE}last`,
  answer: (placeKey: string) => `${AUTOPILOT_NOTE}answer:${placeKey}`,
  guess: (guessKey: string) => `${AUTOPILOT_NOTE}guess:${guessKey}`,
  undone: (undoKey: string) => `${AUTOPILOT_NOTE}undone:${undoKey}`,
  difference: (accountId: string) => `${AUTOPILOT_NOTE}difference:${accountId}`,
  undelivered: (accountId: string) =>
    `${AUTOPILOT_NOTE}undelivered:${accountId}`,
  card: (accountId: string) => `${AUTOPILOT_NOTE}card:${accountId}`,
  name: (charge: string) => `${AUTOPILOT_NOTE}name:${charge}`,
};

/**
 * What a repeated charge is named by: a store that bills three services under
 * one name sends three amounts, and nothing else tells them apart.
 */
export function chargeKey(payeeId: string, amount: number): string {
  return `${payeeId}:${Math.abs(amount)}`;
}

export type AutopilotTrigger = 'import' | 'app' | 'user';

/** An entry as it was, so taking an action back restores it. */
type Before = { payee: string | null; category: string | null };

export type AutopilotLogItem =
  | {
      type: 'link';
      outflowId: string;
      inflowId: string;
      /** Where it left from and where it got to. */
      from: string;
      to: string;
      date: string;
      isCardPayment: boolean;
      amount: number;
      before: { outflow: Before; inflow: Before };
      undone?: true;
    }
  | {
      type: 'expect';
      outflowId: string;
      inflowId: string;
      account: string;
      date: string;
      amount: number;
      before: { outflow: Before };
      undone?: true;
    }
  | {
      type: 'removeDuplicate';
      id: string;
      account: string;
      date: string;
      name: string;
      amount: number;
      openingId: string | null;
      /** The bank listed it once and then dropped it, with nothing instead. */
      isWithdrawn?: true;
      undone?: true;
    }
  | {
      type: 'categorize';
      id: string;
      category: string;
      previous: string | null;
      reason: CategoryReason;
      confidence: Confidence;
      undone?: true;
    }
  | {
      type: 'adjustOpening';
      account: string;
      openingId: string;
      amount: number;
      isNew: boolean;
      undone?: true;
    }
  | {
      type: 'retireReminder';
      id: string;
      name: string | null;
      /** The day it was waiting for. */
      date: string;
      undone?: true;
    }
  /** Names tidied up: counted, not listed. */
  | { type: 'payees'; count: number };

export type AutopilotRun = {
  /** ISO timestamp, and what the run is known by. */
  at: string;
  trigger: AutopilotTrigger;
  items: AutopilotLogItem[];
};

export type AutopilotCounts = {
  linked: number;
  expected: number;
  settled: number;
  duplicates: number;
  categorized: number;
  named: number;
  openings: number;
  reminders: number;
  questions: number;
};

export type AutopilotStatus = {
  questions: AutopilotQuestion[];
  checks: AccountCheck[];
  /** Accounts that are credit cards, told by their own entries. */
  cardIds: string[];
  /** What the bank says about each card, by account; absent until it does. */
  cards: Record<string, CardDetails>;
  /** What the user calls a repeated charge, by `chargeKey`. */
  names: Record<string, string>;
  /** Something to do since the last run. */
  isPending: boolean;
  lastRun: { at: string; trigger: AutopilotTrigger } | null;
  /** Newest first. */
  runs: AutopilotRun[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parse(
  note: string | null | undefined,
): Record<string, unknown> | null {
  if (!note) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(note);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

function readTrigger(value: unknown): AutopilotTrigger {
  return value === 'import' || value === 'user' ? value : 'app';
}

const ITEM_TYPES = new Set([
  'link',
  'expect',
  'removeDuplicate',
  'categorize',
  'adjustOpening',
  'retireReminder',
  'payees',
]);

/** Only what this module wrote: the shape is ours, the storage is shared. */
function isLogItem(value: unknown): value is AutopilotLogItem {
  return (
    isRecord(value) &&
    typeof value.type === 'string' &&
    ITEM_TYPES.has(value.type)
  );
}

export function readRun(note: string | null | undefined): AutopilotRun | null {
  const value = parse(note);
  if (!value || typeof value.at !== 'string' || !Array.isArray(value.items)) {
    return null;
  }
  return {
    at: value.at,
    trigger: readTrigger(value.trigger),
    items: value.items.filter(isLogItem),
  };
}

export function readLast(
  note: string | null | undefined,
): AutopilotStatus['lastRun'] {
  const value = parse(note);
  return value && typeof value.at === 'string'
    ? { at: value.at, trigger: readTrigger(value.trigger) }
    : null;
}

/** Transaction ids, as `rememberUndelivered` leaves them. */
export function readIds(note: string | null | undefined): string[] {
  try {
    const value: unknown = JSON.parse(note || '[]');
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export function readDifference(
  note: string | null | undefined,
): { amount: number; since: string } | null {
  const value = parse(note);
  return value &&
    typeof value.amount === 'number' &&
    typeof value.since === 'string'
    ? { amount: value.amount, since: value.since }
    : null;
}
