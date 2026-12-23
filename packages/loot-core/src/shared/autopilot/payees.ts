import type { Ledger } from './ledger';
import { isNameless } from './merchants';
import { isPrintedName } from './places';
import type { Place } from './places';
import { compact } from './text';
import type { AutopilotAction, AutopilotInput } from './types';

/**
 * One payee per place.
 *
 * Every spelling a bank uses became a payee of its own, so the lists read
 * like a statement and nothing learned about one spelling reached the next.
 * A name the user wrote always wins over the bank's.
 */

/** Names an earlier import copied from the statement, not written by anyone. */
const STATEMENT_NAME =
  /^(pix\s+(transf|qrs)|pay\s|dev\s+pix|pag\s+boleto|rend(imentos)?\s|entrada\s|remuneracao|seguro\s+cartao|iof\b|juros\b|pagamento\b|fatura\b)/i;

export function planPayees(
  input: AutopilotInput,
  ledger: Ledger,
  places: ReadonlyMap<string, Place>,
): AutopilotAction[] {
  const payees = new Map(input.payees.map(payee => [payee.id, payee]));

  // What the bank printed on each payee's entries.
  const texts = new Map<string, Set<string>>();
  const uses = new Map<string, string[]>();
  for (const transaction of ledger.all()) {
    if (transaction.payee === null || !places.has(transaction.id)) {
      continue;
    }
    const printed = texts.get(transaction.payee) ?? new Set<string>();
    for (const text of [
      transaction.importedPayee,
      transaction.entry?.description,
    ]) {
      if (text) {
        printed.add(text);
      }
    }
    texts.set(transaction.payee, printed);
    uses.set(transaction.payee, [
      ...(uses.get(transaction.payee) ?? []),
      transaction.id,
    ]);
  }
  const isWritten = (payeeId: string) => {
    const payee = payees.get(payeeId);
    const printed = [...(texts.get(payeeId) ?? [])];
    return (
      payee !== undefined &&
      printed.length > 0 &&
      !STATEMENT_NAME.test(payee.name) &&
      !isPrintedName(payee.name, printed)
    );
  };

  // The entries of each place, and the payees they carry today.
  const groups = new Map<string, { place: Place; ids: string[] }>();
  for (const transaction of ledger.all()) {
    const place = places.get(transaction.id);
    if (!place || transaction.isSplit || isNameless(place.key)) {
      continue;
    }
    if (transaction.payee && payees.get(transaction.payee)?.transferAccount) {
      continue;
    }
    const group = groups.get(place.key) ?? { place, ids: [] };
    group.ids.push(transaction.id);
    groups.set(place.key, group);
  }

  const byName = new Map<string, string[]>();
  for (const payee of input.payees) {
    if (!payee.transferAccount) {
      const key = compact(payee.name);
      byName.set(key, [...(byName.get(key) ?? []), payee.id]);
    }
  }

  // Which payee each place ends up with.
  const claimed = new Set<string>();
  const targets = new Map<
    string,
    { payeeId: string | null; name: string; isRenamed: boolean }
  >();
  const ordered = [...groups].sort(
    (a, b) => b[1].ids.length - a[1].ids.length || a[0].localeCompare(b[0]),
  );
  for (const [key, { place, ids }] of ordered) {
    const counts = new Map<string, number>();
    for (const id of ids) {
      const payee = ledger.get(id)?.payee;
      if (payee) {
        counts.set(payee, (counts.get(payee) ?? 0) + 1);
      }
    }
    const current = [...counts]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id]) => id);

    const written = current.find(isWritten);
    if (written) {
      targets.set(key, {
        payeeId: written,
        name: payees.get(written)?.name ?? place.name,
        isRenamed: false,
      });
      claimed.add(written);
      continue;
    }

    const named = byName.get(compact(place.name)) ?? [];
    const target =
      named.find(
        id => !claimed.has(id) && payees.get(id)?.name === place.name,
      ) ??
      named.find(id => !claimed.has(id)) ??
      current.find(id => !claimed.has(id)) ??
      null;
    if (target) {
      claimed.add(target);
    }
    targets.set(key, {
      payeeId: target,
      name: place.name,
      isRenamed: target !== null && payees.get(target)?.name !== place.name,
    });
  }

  const actions: AutopilotAction[] = [];
  // Who takes over a payee once all its entries left it.
  const leaving = new Map<string, Map<string, number>>();
  const moves = new Map<string, string[]>();
  for (const [key, { ids }] of ordered) {
    const target = targets.get(key);
    if (!target) {
      continue;
    }
    const moved = ids.filter(id => ledger.get(id)?.payee !== target.payeeId);
    if (target.payeeId === null || moved.length > 0) {
      moves.set(key, moved);
    }
    for (const id of moved) {
      const from = ledger.get(id)?.payee;
      if (from) {
        const heirs = leaving.get(from) ?? new Map<string, number>();
        heirs.set(key, (heirs.get(key) ?? 0) + 1);
        leaving.set(from, heirs);
      }
    }
  }
  const merged = new Map<string, string[]>();
  for (const [payeeId, heirs] of leaving) {
    const leaves = [...heirs.values()].reduce((sum, count) => sum + count, 0);
    if (claimed.has(payeeId) || leaves < (uses.get(payeeId)?.length ?? 0)) {
      continue;
    }
    const heir = [...heirs].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0][0];
    merged.set(heir, [...(merged.get(heir) ?? []), payeeId]);
  }

  for (const [key] of ordered) {
    const target = targets.get(key);
    const transactionIds = moves.get(key) ?? [];
    const mergedIds = merged.get(key) ?? [];
    if (
      !target ||
      (transactionIds.length === 0 &&
        mergedIds.length === 0 &&
        !target.isRenamed)
    ) {
      continue;
    }
    actions.push({ type: 'payee', ...target, transactionIds, mergedIds });
  }
  return actions;
}
