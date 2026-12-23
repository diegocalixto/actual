import type { BankEntry } from './bank-entry';
import type { HintCategory } from './category-hints';

export type AutopilotAccount = {
  id: string;
  name: string;
  isOffBudget: boolean;
  isClosed: boolean;
  /** What the bank said the balance was on the last import, in minor units. */
  bankBalance: number | null;
  /** `YYYY-MM-DD`: the last day it can speak for. See `lastKnownDay`. */
  knownUntil: string;
};

export type AutopilotPayee = {
  id: string;
  name: string;
  /** Set on the payee that stands for one of the file's own accounts. */
  transferAccount: string | null;
};

export type AutopilotCategory = HintCategory;

export type AutopilotTransaction = {
  id: string;
  account: string;
  /** `YYYY-MM-DD` */
  date: string;
  /** Integer minor units. */
  amount: number;
  payee: string | null;
  category: string | null;
  notes: string | null;
  importedId: string | null;
  importedPayee: string | null;
  transferId: string | null;
  isCleared: boolean;
  isReconciled: boolean;
  /** Part of a split, on either side of it. */
  isSplit: boolean;
  isStartingBalance: boolean;
  entry: BankEntry | null;
};

/** A charge the user wrote down to expect; see `retireReminders`. */
export type AutopilotReminder = {
  id: string;
  name: string | null;
  /** `null` when it names no account. */
  account: string | null;
  /** `YYYY-MM-DD`, the day it is waiting for. */
  nextDate: string;
  /** The last entry that answered it. */
  lastAnswered: string | null;
};

/** How sure a category is, which decides whether the user is asked to look. */
export type Confidence = 'certain' | 'likely' | 'guess';

/** Where a category came from. */
export type CategoryReason =
  | 'answer'
  | 'history'
  | 'merchant'
  | 'bank'
  | 'words'
  | 'person'
  | 'pixOnCredit'
  | 'learned';

export type AutopilotAction =
  /** Two entries that are one transfer between the file's own accounts. */
  | {
      type: 'link';
      outflowId: string;
      inflowId: string;
      isCardPayment: boolean;
      amount: number;
    }
  /**
   * A card payment that left the account and the card has not listed yet: its
   * other half is written down now, so the money is not counted twice while
   * the bank catches up.
   */
  | {
      type: 'expect';
      outflowId: string;
      inflowId: string;
      account: string;
      date: string;
      amount: number;
    }
  /** The card listed the payment: the half written down in advance goes. */
  | { type: 'settle'; expectedId: string; outflowId: string; inflowId: string }
  /**
   * One entry the bank delivered twice. `openingId` is set when the first
   * import had already counted the repeated entry into the opening balance,
   * which then has to give the amount back.
   */
  | {
      type: 'removeDuplicate';
      id: string;
      /** `null` when the bank dropped the entry and listed no other for it. */
      keptId: string | null;
      account: string;
      amount: number;
      openingId: string | null;
    }
  /** The import was unsure about an entry and the balances settle it. */
  | { type: 'clearDoubt'; id: string; notes: string | null }
  /** Spellings of one place brought under one payee. */
  | {
      type: 'payee';
      /** `null` when no payee carries the name yet. */
      payeeId: string | null;
      name: string;
      /** Entries to move to it. */
      transactionIds: string[];
      /** Payees nothing points to afterwards. */
      mergedIds: string[];
      isRenamed: boolean;
    }
  | {
      type: 'categorize';
      id: string;
      category: string;
      previous: string | null;
      reason: CategoryReason;
      confidence: Confidence;
      /** Where to remember it when it is a guess. */
      guessKey: string;
    }
  /** The opening balance corrected so the account agrees with the bank. */
  | {
      type: 'adjustOpening';
      account: string;
      /** `null` when the account never had an opening balance. */
      openingId: string | null;
      /** What to add to it, in minor units. */
      amount: number;
    }
  /** A reminder of a charge that stopped coming. */
  | { type: 'retireReminder'; id: string; name: string | null; date: string };

/** One merchant the user may want to look at. */
export type AutopilotQuestion = {
  /** The merchant's key, or the entry's id when the bank named no one. */
  key: string;
  /** `null` when the bank named no one, so an answer teaches nothing. */
  name: string | null;
  /** Newest first. */
  transactionIds: string[];
  count: number;
  /** Sum in minor units, signed. */
  total: number;
  lastDate: string;
  /** Where it was paid from; `null` when from more than one account. */
  account: string | null;
  /** What the entries carry now, or what is offered when they carry nothing. */
  suggestion: string | null;
  /** The suggestion was already applied and only awaits a look. */
  isApplied: boolean;
};

export type AccountCheck = {
  account: string;
  /** What the app adds up to, leaving out what the bank has yet to list. */
  known: number;
  bank: number;
  /** `known - bank`. */
  difference: number;
  /** Payments made and not listed by the bank yet. */
  inTransit: number;
};

export type AutopilotMemory = {
  /** Merchant key → the category the user chose for it. */
  answers: Readonly<Record<string, string>>;
  /**
   * `guessKey` → the category guessed. It stays a guess, however many entries
   * follow it, until the user answers or files one of them elsewhere.
   */
  guesses: Readonly<Record<string, string>>;
  /** What the user took back, by `undoKey`. Never done again. */
  undone: ReadonlySet<string>;
  /**
   * Account → the difference to the bank last seen and since when, so that
   * only one that stays put is written off against the opening balance.
   */
  differences: Readonly<Record<string, { amount: number; since: string }>>;
  /** Entries missing from the bank's latest statement, which had them before. */
  undelivered: ReadonlySet<string>;
};

export type AutopilotInput = {
  /** `YYYY-MM-DD` */
  today: string;
  accounts: readonly AutopilotAccount[];
  categories: readonly AutopilotCategory[];
  payees: readonly AutopilotPayee[];
  transactions: readonly AutopilotTransaction[];
  /** The ones still waiting, not those already done with. */
  reminders: readonly AutopilotReminder[];
  memory: AutopilotMemory;
  /** Stable id for the half of a payment written down in advance. */
  expectedIdFor: (outflowId: string) => string;
};

export type AutopilotPlan = {
  actions: AutopilotAction[];
  questions: AutopilotQuestion[];
  checks: AccountCheck[];
  /** Accounts whose entries are purchases on credit. */
  cardIds: string[];
};
