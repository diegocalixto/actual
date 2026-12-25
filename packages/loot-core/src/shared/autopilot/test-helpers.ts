import { readBankEntry } from './bank-entry';
import type {
  AutopilotAccount,
  AutopilotInput,
  AutopilotTransaction,
} from './types';

/**
 * A made-up household: two banks, a card and the usual entries, printed the
 * way Pluggy delivers them. No real person, shop or amount is in here.
 */

export const OWNER = '11111111111';
export const FRIEND = '22222222222';
export const COMPANY = '33333333000133';

export const accounts: Array<Omit<AutopilotAccount, 'knownUntil'>> = [
  {
    id: 'conta-a',
    name: 'Azul Conta',
    isOffBudget: false,
    isClosed: false,
    bankBalance: null,
  },
  {
    id: 'conta-b',
    name: 'Verde Conta',
    isOffBudget: false,
    isClosed: false,
    bankBalance: null,
  },
  {
    id: 'cartao-a',
    name: 'Azul Cartão',
    isOffBudget: false,
    isClosed: false,
    bankBalance: null,
  },
];

export const categories: AutopilotInput['categories'] = [
  ['salario', 'Salário', true],
  ['pix-recebido', 'Pix recebido', true],
  ['outras-receitas', 'Outras receitas', true],
  ['rendimentos', 'Rendimentos de investimentos', true],
  ['pix-enviado', 'Pix enviado', false],
  ['mercado', 'Supermercado', false],
  ['farmacia', 'Farmácia', false],
  ['restaurantes', 'Restaurantes e bares', false],
  ['delivery', 'Delivery', false],
  ['combustivel', 'Combustível', false],
  ['academia', 'Academia', false],
  ['assinaturas', 'Assinaturas', false],
  ['compras', 'Compras diversas', false],
  ['ia', 'Ferramentas de IA', false],
  ['impostos', 'Impostos e IOF', false],
  ['tarifas', 'Tarifas bancárias', false],
  ['financiamentos', 'Financiamentos', false],
].map(([id, name, isIncome]) => ({
  id: String(id),
  name: String(name),
  isIncome: Boolean(isIncome),
  isHidden: false,
}));

export const transferPayees: AutopilotInput['payees'] = accounts.map(
  account => ({
    id: `transferencia-${account.id}`,
    name: account.name,
    transferAccount: account.id,
  }),
);

let next = 0;

type Raw = Record<string, string | number | boolean>;

/** The record of a Pix, a boleto or a TED, as the bank account delivers it. */
export function moneySent(
  categoryId: string,
  from: string,
  to: string,
  operationType = 'PIX',
): Raw {
  const type = (document: string) => (document.length === 14 ? 'CNPJ' : 'CPF');
  return {
    categoryId,
    operationType,
    'paymentData.payer.documentNumber.type': type(from),
    'paymentData.payer.documentNumber.value': from,
    'paymentData.receiver.documentNumber.type': type(to),
    'paymentData.receiver.documentNumber.value': to,
  };
}

/** The record of a purchase on a card. */
export function cardPurchase(categoryId: string, mcc?: number): Raw {
  return {
    categoryId,
    operationType: 'PAGAMENTO',
    'creditCardMetadata.cardNumber': '0000',
    ...(mcc ? { 'creditCardMetadata.payeeMCC': mcc } : {}),
  };
}

export function entry(
  account: string,
  date: string,
  amount: number,
  printed: string,
  raw: Raw = {},
  changes: Partial<AutopilotTransaction> = {},
): AutopilotTransaction {
  next += 1;
  const id = changes.id ?? `t${String(next).padStart(4, '0')}`;
  return {
    id,
    account,
    date,
    amount,
    payee: null,
    category: null,
    notes: null,
    importedId: `banco-${id}`,
    importedPayee: printed,
    transferId: null,
    isCleared: raw.booked !== false,
    isReconciled: false,
    isSplit: false,
    isStartingBalance: false,
    entry: readBankEntry(
      JSON.stringify({
        booked: true,
        description: printed,
        amount: amount / 100,
        ...raw,
      }),
    ),
    ...changes,
  };
}

export function input(
  transactions: AutopilotTransaction[],
  {
    balances = {},
    knownUntil = {},
    payees = [],
    reminders = [],
    memory = {},
    today = '2026-05-20',
  }: {
    balances?: Record<string, number>;
    /** Accounts not read for some days, by the last day they were. */
    knownUntil?: Record<string, string>;
    payees?: AutopilotInput['payees'];
    reminders?: AutopilotInput['reminders'];
    memory?: Partial<AutopilotInput['memory']>;
    today?: string;
  } = {},
): AutopilotInput {
  return {
    today,
    accounts: accounts.map(account => ({
      ...account,
      bankBalance: balances[account.id] ?? null,
      knownUntil: knownUntil[account.id] ?? today,
    })),
    categories,
    payees: [...transferPayees, ...payees],
    transactions,
    reminders,
    memory: {
      answers: {},
      guesses: {},
      undone: new Set(),
      differences: {},
      undelivered: new Set(),
      ...memory,
    },
    expectedIdFor: id => `previsto-${id}`,
  };
}
