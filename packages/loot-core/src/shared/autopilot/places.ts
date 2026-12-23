import { isCompanyCounterparty, isSamePersonTransfer } from './bank-entry';
import type { Ledger } from './ledger';
import { isNameless, isRefund, readMerchant } from './merchants';
import type { MerchantName } from './merchants';
import { compact } from './text';
import type { AutopilotTransaction } from './types';

/** Who or what is on the other side of an entry. */
export type Place = MerchantName & {
  /** Money sent to, or received from, a person rather than a business. */
  isPerson: boolean;
  isCompany: boolean;
  /** Every name the entry carries, the legal one included. */
  words: string;
  /** Money coming back from somewhere it had gone. */
  isRefund: boolean;
};

/**
 * What each bank writes in front of the name in its own description. After
 * it comes the name on the counter, which for a small business is the one the
 * customer knows: the company behind a gym or a bakery is a name nobody
 * recognizes on a list.
 */
const DESCRIPTION_LEAD =
  /^(?:pagamento\s+de\s+pix\s+qr\s+code|pix\s+enviado\s+com\s+cart[aã]o|pix\s+(?:enviado|recebido|devolvido)|compra\s+(?:no\s+)?d[eé]bito|pagamento\s+de\s+(?:boleto|seguro)|transfer[eê]ncia\s+(?:recebida|enviada)(?:\s+pelo\s+pix)?)\s*\|?\s*(.+)$/i;
/** A company that only moves the money, not the one that was paid. */
const PAYMENT_COMPANY = /INSTITUICAO DE PAGAMENTO|PAGAMENTOS|BANCO /;

function tradeName(description: string): string | null {
  const name = DESCRIPTION_LEAD.exec(description.replace(/\s+/g, ' '))?.[1];
  return name && !PAYMENT_COMPANY.test(name.toUpperCase()) ? name.trim() : null;
}

function readPlace(
  transaction: AutopilotTransaction,
  payeeName: string | null,
): Place {
  const { entry } = transaction;
  const printed = transaction.importedPayee || payeeName || '';
  const isOutflow = transaction.amount < 0;
  const isMoneySent =
    /^(PIX|TED|DOC|TRANSFERENCIA|BOLETO|OPERACAO_CREDITO)/.test(
      entry?.operationType ?? '',
    );
  const counterparty = isOutflow ? entry?.receiver : entry?.payer;
  const isCompany =
    (isMoneySent || counterparty?.document != null) &&
    isCompanyCounterparty(entry, printed, isOutflow);
  const isPerson =
    !isCompany &&
    counterparty?.type?.toUpperCase() === 'CPF' &&
    !isSamePersonTransfer(entry);

  let merchant = readMerchant(printed);
  const trade = isCompany && entry ? tradeName(entry.description) : null;
  if (!merchant.isKnown && trade) {
    const byTrade = readMerchant(trade);
    if (byTrade.isKnown || !isNameless(byTrade.key)) {
      merchant = byTrade;
    }
  }
  return {
    ...merchant,
    isPerson,
    isCompany,
    words: trade ? `${printed} ${trade}` : printed,
    isRefund: !isOutflow && isRefund(printed),
  };
}

/** The place of every entry, with the spellings of one place agreeing. */
export function readPlaces(
  ledger: Ledger,
  payeeNames: ReadonlyMap<string, string>,
): Map<string, Place> {
  const places = new Map<string, Place>();
  for (const transaction of ledger.all()) {
    if (transaction.transferId === null && !transaction.isStartingBalance) {
      places.set(
        transaction.id,
        readPlace(
          transaction,
          transaction.payee
            ? (payeeNames.get(transaction.payee) ?? null)
            : null,
        ),
      );
    }
  }

  // A name cut by the statement belongs to the one full name it starts, when
  // there is exactly one.
  const full = new Map<string, Place>();
  const people = new Set<string>();
  for (const place of places.values()) {
    if (!place.isCut && !isNameless(place.key)) {
      full.set(place.key, place);
    }
    if (place.isPerson) {
      people.add(place.key);
    }
  }
  for (const [id, place] of places) {
    if (!place.isCut || full.has(place.key) || place.key.length < 4) {
      continue;
    }
    const matches = [...full.keys()].filter(key => key.startsWith(place.key));
    const match = matches.length === 1 ? full.get(matches[0]) : undefined;
    if (match) {
      places.set(id, {
        ...match,
        isPerson: place.isPerson || match.isPerson,
      });
    }
  }
  // Once someone is known to be a person, they are one on every line.
  for (const [id, place] of places) {
    if (!place.isPerson && !place.isKnown && people.has(place.key)) {
      places.set(id, { ...place, isPerson: true });
    }
  }
  return places;
}

/** The payee's name says no more than the bank's text did. */
export function isPrintedName(name: string, texts: readonly string[]): boolean {
  const own = compact(name);
  if (own.length < 3) {
    return true;
  }
  return texts.some(text => {
    const printed = compact(text);
    return (
      printed.length >= 3 && (printed.includes(own) || own.includes(printed))
    );
  });
}
