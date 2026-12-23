import * as monthUtils from '@actual-app/core/shared/months';

/** Brazilian national bank holidays on a fixed day, as `MM-DD`. */
const FIXED_HOLIDAYS = new Set([
  '01-01',
  '04-21',
  '05-01',
  '09-07',
  '10-12',
  '11-02',
  '11-15',
  '11-20',
  '12-25',
]);

/** Easter Sunday, by the anonymous Gregorian algorithm. */
function easter(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Carnival Monday and Tuesday, Good Friday and Corpus Christi. */
const AROUND_EASTER = [-48, -47, -2, 60];

export function isBusinessDay(day: string): boolean {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  if (weekday === 0 || weekday === 6 || FIXED_HOLIDAYS.has(day.slice(5))) {
    return false;
  }
  const sunday = easter(Number(day.slice(0, 4)));
  return !AROUND_EASTER.some(
    offset => monthUtils.addDays(sunday, offset) === day,
  );
}

export function firstBusinessDay(month: string): string {
  let day = `${month}-01`;
  while (!isBusinessDay(day)) {
    day = monthUtils.addDays(day, 1);
  }
  return day;
}
