export type BreakRecord = {
  id: number;
  startedAt: string;
  endedAt: string | null;
};

export type RawAttendance = {
  id: number;
  workDate: string;
  clockIn: string;
  clockOut: string | null;
  breaks: BreakRecord[];
};

export type AttendanceStatus = 'working' | 'on_break' | 'completed';

export type EnrichedAttendance = RawAttendance & {
  breakSeconds: number;
  workedSeconds: number;
  status: AttendanceStatus;
  openBreak: BreakRecord | null;
};

export function breakSecondsTotal(
  breaks: BreakRecord[],
  clockOut: string | null,
  nowMs: number
): number {
  const cap = clockOut ? new Date(clockOut).getTime() : nowMs;
  let total = 0;
  for (const item of breaks) {
    const start = new Date(item.startedAt).getTime();
    if (Number.isNaN(start)) continue;
    const rawEnd = item.endedAt ? new Date(item.endedAt).getTime() : cap;
    const end = Math.min(rawEnd, cap);
    if (end > start) total += (end - start) / 1000;
  }
  return Math.round(total);
}

export function enrichAttendance(row: RawAttendance, nowMs = Date.now()): EnrichedAttendance {
  const clockOut = row.clockOut;
  const openBreak = clockOut ? null : row.breaks.find((item) => !item.endedAt) || null;
  const breakSeconds = breakSecondsTotal(row.breaks, clockOut, nowMs);
  const endMs = clockOut ? new Date(clockOut).getTime() : nowMs;
  const startMs = new Date(row.clockIn).getTime();
  const workedSeconds = Math.max(0, Math.round((endMs - startMs) / 1000) - breakSeconds);
  const status: AttendanceStatus = clockOut ? 'completed' : openBreak ? 'on_break' : 'working';
  return {
    ...row,
    breaks: row.breaks.map((item) => ({
      ...item,
      startedAt: new Date(item.startedAt).toISOString(),
      endedAt: item.endedAt ? new Date(item.endedAt).toISOString() : null,
    })),
    clockIn: new Date(row.clockIn).toISOString(),
    clockOut: clockOut ? new Date(clockOut).toISOString() : null,
    openBreak: openBreak
      ? {
          id: openBreak.id,
          startedAt: new Date(openBreak.startedAt).toISOString(),
          endedAt: null,
        }
      : null,
    breakSeconds,
    workedSeconds,
    status,
  };
}

export function normalizeBreaks(value: unknown): BreakRecord[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      id: Number(item.id),
      startedAt: String(item.startedAt),
      endedAt: item.endedAt ? String(item.endedAt) : null,
    }))
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
}
