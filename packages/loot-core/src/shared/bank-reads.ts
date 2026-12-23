import * as monthUtils from './months';

/**
 * `last_sync` is stored as epoch milliseconds in a string. `new Date(string)`
 * cannot read that and yields an invalid date.
 */
export function parseSyncTimestamp(
  ts: string | number | null | undefined,
): number | null {
  if (ts == null || ts === '') return null;
  // The whole string has to be the number: `parseInt` would read
  // "1761480000000abc" as a real instant.
  if (typeof ts === 'string' && !/^\d+$/.test(ts)) return null;
  const value = typeof ts === 'number' ? ts : Number(ts);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * The last day an account can speak for, as `YYYY-MM-DD`.
 *
 * A bank lists a day's entries by the next morning, so one read today or
 * yesterday is taken to be up to date. Past that, the days since the last read
 * are blank: what has not come in them is not late, and a month without them
 * is not a cheap one. An account no bank feeds is as current as its owner
 * keeps it.
 */
export function lastKnownDay(
  lastSync: string | number | null | undefined,
  today: string,
): string {
  const read = parseSyncTimestamp(lastSync);
  if (read === null) {
    return today;
  }
  const day = monthUtils.dayFromDate(new Date(read));
  return day < monthUtils.subDays(today, 1) ? day : today;
}
