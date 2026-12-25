import * as db from '#server/db';
import { noteId } from '#shared/autopilot/journal';
import type { CardDetails } from '#shared/card-details';
import * as monthUtils from '#shared/months';

/**
 * What an import learns from the bank's statement besides the entries on it,
 * written down as notes for the autopilot and the screens to read.
 */

/** An entry can be dated here a few days away from the bank's own date. */
const DATE_MARGIN = 8;

/**
 * Entries this file got from the bank that the bank no longer lists.
 *
 * A pending card line is not a promise: the bank may drop it and list the
 * purchase again under another id, or never charge it at all. Every import
 * brings the whole recent statement, so what is missing from it is known at
 * no cost, and it is the best evidence there is that an entry was replaced.
 * The import only writes the list down; what to do about it is decided with
 * the balances in hand (`planDuplicates`).
 */
export async function rememberUndelivered(
  accountId: string,
  delivered: ReadonlyArray<{ transactionId?: string | null; date?: string }>,
): Promise<void> {
  const dates = delivered.flatMap(({ date }) => (date ? [date] : [])).sort();
  if (dates.length === 0) {
    return;
  }
  const ids = new Set(delivered.map(({ transactionId }) => transactionId));
  const rows = await db.all<{ id: string; imported_id: string }>(
    `SELECT id, imported_id FROM v_transactions
      WHERE account = ? AND imported_id IS NOT NULL
        AND raw_synced_data IS NOT NULL AND date >= ?
      ORDER BY id`,
    [accountId, db.toDateRepr(monthUtils.addDays(dates[0], DATE_MARGIN))],
  );
  const missing = JSON.stringify(
    rows.filter(row => !ids.has(row.imported_id)).map(row => row.id),
  );

  await writeNote(noteId.undelivered(accountId), missing, '[]');
}

export async function rememberCard(
  accountId: string,
  card: CardDetails,
): Promise<void> {
  await writeNote(noteId.card(accountId), JSON.stringify(card), null);
}

/** Notes reach every device, so one that says the same is not written again. */
async function writeNote(id: string, note: string, empty: string | null) {
  const stored = await db.first<{ note: string | null }>(
    'SELECT note FROM notes WHERE id = ?',
    [id],
  );
  if ((stored?.note ?? empty) !== note) {
    await db.update('notes', { id, note });
  }
}
