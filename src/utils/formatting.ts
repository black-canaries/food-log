import { format, parseISO, startOfDay, endOfDay, subDays, isToday, isYesterday } from 'date-fns';

/**
 * Format date for display
 */
export function formatDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;

  if (isToday(dateObj)) {
    return 'Today';
  } else if (isYesterday(dateObj)) {
    return 'Yesterday';
  }

  return format(dateObj, 'MMM d, yyyy');
}

/**
 * Format time for display
 */
export function formatTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'h:mm a');
}

/**
 * Format date and time for display
 */
export function formatDateTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;

  if (isToday(dateObj)) {
    return `Today at ${formatTime(dateObj)}`;
  } else if (isYesterday(dateObj)) {
    return `Yesterday at ${formatTime(dateObj)}`;
  }

  return format(dateObj, 'MMM d, yyyy \'at\' h:mm a');
}

/**
 * Get ISO string for current date/time
 */
export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Get start of day as ISO string
 */
export function getStartOfDay(date: Date = new Date()): string {
  return startOfDay(date).toISOString();
}

/**
 * Get end of day as ISO string
 */
export function getEndOfDay(date: Date = new Date()): string {
  return endOfDay(date).toISOString();
}

/**
 * Get date range for last N days
 */
export function getDateRange(days: number): { start: string; end: string } {
  const end = new Date();
  const start = subDays(end, days);

  return {
    start: startOfDay(start).toISOString(),
    end: endOfDay(end).toISOString(),
  };
}

/**
 * Format meal type for display
 */
export function formatMealType(mealType: string): string {
  return mealType.charAt(0).toUpperCase() + mealType.slice(1);
}

/**
 * Format number with decimal places
 */
export function formatNumber(value: number, decimals: number = 1): string {
  return value.toFixed(decimals);
}

/**
 * Validate numeric input
 */
export function parseNumericInput(value: string): number | null {
  const parsed = parseFloat(value);
  if (isNaN(parsed)) return null;
  return parsed;
}
