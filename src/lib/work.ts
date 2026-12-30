export const DEFAULT_WORK_DAYS = [0, 1, 2, 3, 4, 6];
export const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function normalizeWorkDays(value: unknown): number[] {
  if (!Array.isArray(value)) return DEFAULT_WORK_DAYS;
  const days = Array.from(
    new Set(
      value
        .map((item) => Number(item))
        .filter((item) => Number.isInteger(item) && item >= 0 && item <= 6)
    )
  ).sort((a, b) => a - b);
  return days.length > 0 ? days : DEFAULT_WORK_DAYS;
}

export function isWorkday(dateStr: string, workDays: number[] = DEFAULT_WORK_DAYS): boolean {
  const [year, month, day] = dateStr.split('-').map(Number);
  return workDays.includes(new Date(Date.UTC(year, month - 1, day)).getUTCDay());
}

export function scheduledHours(company: { shiftStart: string; shiftEnd: string; breakMinutes: number }): number {
  const [startHour, startMinute] = company.shiftStart.split(':').map(Number);
  const [endHour, endMinute] = company.shiftEnd.split(':').map(Number);
  let minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  if (minutes <= 0) minutes += 24 * 60;
  return Math.max(0.5, (minutes - company.breakMinutes) / 60);
}

export function timeToMinutes(value: string): number {
  const [hour, minute] = value.split(':').map(Number);
  return (Number.isFinite(hour) ? hour : 0) * 60 + (Number.isFinite(minute) ? minute : 0);
}

export function localMinutes(iso: string | Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value || 0);
  return pick('hour') * 60 + pick('minute');
}
