import { DEFAULT_TIMEZONE, isValidTimezone, normalizeTimezone } from '@/lib/preferences';
import { DEFAULT_WORK_DAYS, isWorkday as isWorkdayForSettings } from '@/lib/work';

export let APP_TZ = normalizeTimezone(DEFAULT_TIMEZONE);

/** Update the default display time zone for this browser session. */
export function setAppTimezone(value: string | null | undefined): void {
  if (typeof value === 'string' && isValidTimezone(value)) APP_TZ = value.trim();
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_ONLY = /^\d{4}-\d{2}$/;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function isValidDateStr(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_ONLY.test(value)) return false;
  return dateToUtc(value).toISOString().slice(0, 10) === value;
}

export function isValidMonthStr(value: unknown): value is string {
  if (typeof value !== 'string' || !MONTH_ONLY.test(value)) return false;
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12;
}

export function dateToUtc(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function utcToDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(dateStr: string, days: number): string {
  const date = dateToUtc(dateStr);
  date.setUTCDate(date.getUTCDate() + days);
  return utcToDateStr(date);
}

export function addMonths(monthStr: string, delta: number): string {
  const [year, month] = monthStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function startOfMonth(monthStr: string): string {
  return `${monthStr}-01`;
}

export function endOfMonth(monthStr: string): string {
  const [year, month] = monthStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month, 0));
  return utcToDateStr(date);
}

export function monthOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function todayInTz(timeZone = APP_TZ, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value || '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function isWeekday(dateStr: string, workDays: number[] = DEFAULT_WORK_DAYS): boolean {
  return isWorkdayForSettings(dateStr, workDays);
}

export function countWeekdays(start: string, end: string, workDays: number[] = DEFAULT_WORK_DAYS): number {
  if (start > end) return 0;
  let count = 0;
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 1000) {
    if (isWeekday(cursor, workDays)) count += 1;
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return count;
}

export function countWeekdaysForLeave(start: string, end: string, workDays: number[] = DEFAULT_WORK_DAYS): number {
  return countWeekdays(start, end, workDays);
}

export function eachDate(start: string, end: string): string[] {
  const dates: string[] = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 400) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

export function formatDateOnly(
  dateStr: string,
  options: { weekday?: boolean; year?: boolean; month?: 'short' | 'long' | 'numeric'; day?: 'numeric' | '2-digit' } = {}
): string {
  const { weekday = false, year = true, month = 'short', day = 'numeric' } = options;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: weekday ? 'short' : undefined,
    month,
    day,
    year: year ? 'numeric' : undefined,
  }).format(dateToUtc(dateStr));
}

export function formatDateLong(dateStr: string): string {
  return formatDateOnly(dateStr, { weekday: true, year: true, month: 'long', day: 'numeric' });
}

export function weekdayShort(dateStr: string): string {
  return DAY_NAMES[dateToUtc(dateStr).getUTCDay()];
}

export function dayOfMonth(dateStr: string): number {
  return Number(dateStr.slice(8, 10));
}

export function formatMonthLabel(monthStr: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${monthStr}-01T00:00:00Z`));
}

export function formatMonthShort(monthStr: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${monthStr}-01T00:00:00Z`));
}

export function formatTime(iso: string | Date | null | undefined, timeZone = APP_TZ): string {
  if (!iso) return '—';
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatTimeWithSeconds(date: Date, timeZone = APP_TZ): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatDateFromIso(iso: string, timeZone = APP_TZ): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatSqlDate(value: unknown): string {
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? '').slice(0, 10);
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  return `${minutes}m`;
}

export function formatHours(totalSeconds: number): string {
  return (Math.max(0, totalSeconds) / 3600).toFixed(1);
}

export function formatStopwatch(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export function timezoneLabel(timeZone = APP_TZ): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(new Date());
    return parts.find((part) => part.type === 'timeZoneName')?.value || timeZone;
  } catch {
    return timeZone;
  }
}
