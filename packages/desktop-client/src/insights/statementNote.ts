import { readInstallment } from './entries';

/**
 * What a note says that its line does not say already.
 *
 * An import puts the bank's own description in the note: the kind of movement
 * and the name again, in capitals. Printed under a tidy name and a category it
 * is the same thing a third time, on every line of the list. What a person
 * wrote is another matter, and so are an installment's numbers; both stay. The
 * whole note is always on the entry's own page.
 */
export type StatementNote = {
  /** Worth a line of its own. */
  text: string | null;
  installment: { number: number; total: number } | null;
};

type StatementLine = {
  notes: string | null | undefined;
  /** The names the line is known by: shown, and as the bank sent it. */
  names: ReadonlyArray<string | null | undefined>;
  isImported: boolean;
};

/** How a bank opens a description: with what kind of movement it was. */
const BANK_OPENING =
  /^(pix|pagamento|pagto|compra|transfer[eê]ncia|ted|doc|entrada|sa[ií]da|rendimentos?|remunera\w*|iof|sal[aá]rio|cr[eé]dito|d[eé]bito|estorno|encargos|tarifa|anuidade|saque|dep[oó]sito)\b/i;

/** Marks no person puts in a note: codes, file names, words in capitals. */
const MACHINE_TEXT = /[_*|]|\.txt\b|\bfinal \d{4}\b|\p{Lu}{4,}/u;

function wordsOf(text: string): string[] {
  return (
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[a-z]{3,}/g) ?? []
  );
}

export function readStatementNote({
  notes,
  names,
  isImported,
}: StatementLine): StatementNote {
  const text = notes?.trim() || null;
  if (text === null) {
    return { text: null, installment: null };
  }
  const installment = isImported ? readInstallment(text) : null;
  if (!isImported || text.includes('#')) {
    return { text, installment };
  }

  const known = new Set(names.flatMap(name => wordsOf(name ?? '')));
  const isRepeated = wordsOf(text).every(
    word => known.has(word) || word === 'parcela',
  );
  return {
    text:
      isRepeated || BANK_OPENING.test(text) || MACHINE_TEXT.test(text)
        ? null
        : text,
    installment,
  };
}
