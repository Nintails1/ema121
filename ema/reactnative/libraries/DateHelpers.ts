/**
 * DateHelpers
 *
 * Small utility helpers for working with YYYY-MM-DD date strings used
 * throughout the roster app.
 *
 * Exports:
 * - `formatDateYMD(Date) -> string`: format a `Date` into `YYYY-MM-DD`.
 * - `isToday(string) -> boolean`: quick check whether a date string equals
 *    today, using `formatDateYMD` for a canonical representation.
 *
 * Intent:
 * - Provide a single canonical format for dates to avoid subtle timezone
 *   and formatting inconsistencies across components.
 *
 * Considerations:
 * - These helpers use local time and do not attempt timezone normalization;
 *   if your app must operate across time zones consistently, replace or
 *   extend these helpers with a timezone-aware library.
 *
 * @packageDocumentation
 */
export function formatDateYMD(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * isToday
 *
 * Check whether the supplied `YYYY-MM-DD` string represents today's date
 * according to the local clock.
 *
 * @param dateStr - date string in `YYYY-MM-DD` format
 * @returns `true` when `dateStr` matches today's date
 */
export function isToday(dateStr: string) {
  return dateStr === formatDateYMD(new Date());
}

export default { formatDateYMD, isToday };


