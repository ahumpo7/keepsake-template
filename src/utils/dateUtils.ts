/**
 * Safely parses a YYYY-MM-DD date string as a local date (midnight in local browser timezone)
 * preventing off-by-one errors caused by UTC interpretation in new Date('YYYY-MM-DD').
 */
export function parseLocalDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts.map(Number);
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      return new Date(year, month - 1, day, 0, 0, 0);
    }
  }
  return new Date(dateStr);
}

/**
 * Formats a YYYY-MM-DD date string safely into a readable localized string
 * without timezone offset rollbacks.
 */
export function formatDisplayDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' }
): string {
  if (!dateStr) return '';
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('en-US', options);
}
