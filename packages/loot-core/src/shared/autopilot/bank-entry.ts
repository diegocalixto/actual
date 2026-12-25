/**
 * The bank's own record of an entry, read into the few facts the autopilot
 * decides on.
 *
 * Pluggy delivers far more than an amount and a description: whose document is
 * on each side of a transfer, what the merchant sells, which bill a purchase
 * landed on, whether the entry has settled. The sync has always stored that
 * record (`raw_synced_data`, nested fields flattened to dotted keys) and
 * nothing read it, which is why every purchase used to arrive without a
 * category. Pure functions: no database, no React.
 */

export type BankParty = {
  /** `CPF` for a person, `CNPJ` for a company. */
  type: string | null;
  /** Digits only. Compared, never shown. */
  document: string | null;
  name: string | null;
};

export type BankEntry = {
  /** Settled at the bank, as opposed to still pending. */
  isBooked: boolean;
  description: string;
  /** Pluggy's category code, e.g. `19050001`. */
  categoryId: string | null;
  categoryName: string | null;
  operationType: string | null;
  operationInfo: string | null;
  /** Merchant category code printed on card purchases. */
  mcc: number | null;
  /** The closed bill the entry was filed on, once there is one. */
  billId: string | null;
  /** `YYYY-MM`: the month of the bill it is expected on. */
  billMonth: string | null;
  payer: BankParty | null;
  receiver: BankParty | null;
  /** The provider knows the company behind the purchase. */
  hasMerchantRecord: boolean;
  installment: { number: number; total: number } | null;
  isCardEntry: boolean;
  /** Integer minor units, Actual's sign, as first delivered. */
  amount: number | null;
};

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function digits(value: unknown): string | null {
  const only =
    typeof value === 'string' || typeof value === 'number'
      ? String(value).replace(/\D/g, '')
      : '';
  return only === '' ? null : only;
}

function integer(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(text(value) ?? NaN);
  return Number.isInteger(parsed) ? parsed : null;
}

function party(raw: RawRecord, side: 'payer' | 'receiver'): BankParty | null {
  const prefix = `paymentData.${side}`;
  const document = digits(raw[`${prefix}.documentNumber.value`]);
  const type = text(raw[`${prefix}.documentNumber.type`]);
  const name = text(raw[`${prefix}.name`]);
  return document === null && type === null && name === null
    ? null
    : { type, document, name };
}

/** `null` for an entry typed by hand, or a record that cannot be read. */
export function readBankEntry(
  stored: string | null | undefined,
): BankEntry | null {
  if (!stored) {
    return null;
  }

  let raw: unknown;
  try {
    raw = JSON.parse(stored);
  } catch {
    return null;
  }
  if (!isRecord(raw)) {
    return null;
  }

  const installmentNumber = integer(
    raw['creditCardMetadata.installmentNumber'],
  );
  const installmentTotal = integer(raw['creditCardMetadata.totalInstallments']);
  const billMonth = text(raw['creditCardMetadata.billForecastDate']);
  const amount = typeof raw.amount === 'number' ? raw.amount : null;

  return {
    isBooked: raw.booked !== false,
    description: text(raw.descriptionRaw) ?? text(raw.description) ?? '',
    categoryId: text(raw.categoryId),
    categoryName: text(raw.category),
    operationType: text(raw.operationType),
    operationInfo: text(raw.operationTypeAdditionalInfo),
    mcc: integer(raw['creditCardMetadata.payeeMCC']),
    billId: text(raw['creditCardMetadata.billId']),
    billMonth:
      billMonth !== null && /^\d{4}-\d{2}$/.test(billMonth) ? billMonth : null,
    payer: party(raw, 'payer'),
    receiver: party(raw, 'receiver'),
    hasMerchantRecord:
      text(raw['merchant.cnpj']) !== null ||
      text(raw['merchant.businessName']) !== null,
    installment:
      installmentNumber !== null &&
      installmentTotal !== null &&
      installmentTotal > 1
        ? { number: installmentNumber, total: installmentTotal }
        : null,
    isCardEntry: Object.keys(raw).some(key =>
      key.startsWith('creditCardMetadata.'),
    ),
    amount: amount === null ? null : Math.round(amount * 100),
  };
}

const CARD_PAYMENT_CATEGORY = '05100000';
const CARD_PAYMENT_OPERATION = 'PAGAMENTO_FATURA';
/** What Itaú and Nubank print on a card for the payment they received. */
const CARD_PAYMENT_RECEIVED =
  /^pagamento\s+(recebido|com\s+saldo|efetuado|on\s*-?\s*line|via\s+conta)\b/i;
/** What they print on the account the payment left from. */
const CARD_PAYMENT_SENT =
  /\b(pagamento\s+de\s+fatura|fatura\s+paga|pagto\s+fatura|pgto\s+fatura)\b/i;

/** The entry is a card bill being paid, seen from either side. */
export function isCardPayment(
  entry: BankEntry | null,
  description: string,
): boolean {
  const words = `${entry?.description ?? ''} ${description}`.trim();
  return (
    entry?.categoryId === CARD_PAYMENT_CATEGORY ||
    entry?.operationType === CARD_PAYMENT_OPERATION ||
    CARD_PAYMENT_RECEIVED.test(entry?.description || description) ||
    CARD_PAYMENT_SENT.test(words)
  );
}

/** Pluggy's family for money moved between two accounts of one person. */
const SAME_PERSON_FAMILY = /^04/;
const INTERNAL_TRANSFER = '05060000';

/** Money moved between two accounts of the same holder, by the bank's own record. */
export function isSamePersonTransfer(entry: BankEntry | null): boolean {
  if (entry === null) {
    return false;
  }
  if (entry.categoryId !== null && SAME_PERSON_FAMILY.test(entry.categoryId)) {
    return true;
  }
  const from = entry.payer?.document ?? null;
  const to = entry.receiver?.document ?? null;
  return from !== null && from === to;
}

/** Any movement the bank files under transfers, whoever is on the other side. */
export function isTransferLike(entry: BankEntry | null): boolean {
  return (
    entry !== null &&
    (isSamePersonTransfer(entry) ||
      entry.categoryId === INTERNAL_TRANSFER ||
      (entry.categoryId !== null && entry.categoryId.startsWith('05')) ||
      /^(PIX|TED|DOC|TRANSFERENCIA)/.test(entry.operationType ?? ''))
  );
}

/** Credit the card lent to the account so a Pix could be paid with it. */
const PIX_ON_CREDIT =
  /(cr[eé]dito\s+liberado\s+para\s+pix|valor\s+adicionado\s+(na\s+conta\s+por\s+cart[aã]o\s+de\s+cr[eé]dito|para\s+pix))/i;

export function isPixOnCreditDeposit(description: string): boolean {
  return PIX_ON_CREDIT.test(description);
}

/**
 * Whether the other side of a transfer is a company rather than a person: the
 * document says so, or the bank knows the merchant, or the name carries a
 * company's suffix.
 */
export function isCompanyCounterparty(
  entry: BankEntry | null,
  name: string,
  isOutflow: boolean,
): boolean {
  const side = isOutflow ? entry?.receiver : entry?.payer;
  if (side?.type) {
    return side.type.toUpperCase() === 'CNPJ';
  }
  if (side?.document) {
    return side.document.length === 14;
  }
  return (
    Boolean(entry?.hasMerchantRecord) ||
    /\b(LTDA|S\.?\s?\/?A\.?|EIRELI|MEI|EPP|ME|COMERCIO|SERVICOS|INSTITUICAO)\b\.?$/i.test(
      name,
    )
  );
}
