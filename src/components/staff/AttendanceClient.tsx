'use client';

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Timer,
  Umbrella,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  AttendanceStatusBadge,
  EmptyState,
  ErrorPanel,
  PageHeader,
  PageLoader,
} from '@/components/ui';
import type { EnrichedAttendance } from '@/lib/attendance';
import { apiFetch, cx, errorMessage } from '@/lib/client';
import {
  addMonths,
  dayOfMonth,
  formatDateOnly,
  formatDuration,
  formatMonthLabel,
  formatTime,
  monthOf,
  timezoneLabel,
  weekdayShort,
} from '@/lib/dates';

type StaffAttendanceData = {
  month: string;
  monthLabel: string;
  currentMonth: string;
  timezone: string;
  today: string;
  rows: EnrichedAttendance[];
  summary: { presentDays: number; workedSeconds: number; leaveDays: number };
};

export function StaffAttendanceClient() {
  const [data, setData] = useState<StaffAttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (month?: string) => {
    setLoading(true);
    setError('');
    try {
      const query = month ? `?month=${encodeURIComponent(month)}` : '';
      const next = await apiFetch<StaffAttendanceData>(`/api/staff/attendance${query}`);
      setData(next);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const currentMonth = data?.currentMonth || monthOf(new Date().toISOString().slice(0, 10));

  return (
    <>
      <PageHeader
        eyebrow="My attendance"
        title="Your workdays"
        subtitle="Every clock-in, break, and hour worked — month by month."
      />

      {loading && !data ? (
        <PageLoader label="Loading your attendance…" />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={() => void load()} />
      ) : data ? (
        <>
          <section className="card date-toolbar" aria-label="Choose a month">
            <div className="date-nav">
              <button
                type="button"
                className="icon-btn icon-btn-bordered"
                onClick={() => void load(addMonths(data.month, -1))}
                aria-label="Previous month"
                disabled={loading}
              >
                <ChevronLeft size={19} />
              </button>
              <label className="date-input-wrap month-input-wrap">
                <input
                  type="month"
                  value={data.month}
                  max={currentMonth}
                  onChange={(event) => {
                    if (event.target.value) void load(event.target.value);
                  }}
                  aria-label="Attendance month"
                />
              </label>
              <button
                type="button"
                className="icon-btn icon-btn-bordered"
                onClick={() => void load(addMonths(data.month, 1))}
                aria-label="Next month"
                disabled={loading || data.month >= currentMonth}
              >
                <ChevronRight size={19} />
              </button>
              {data.month !== currentMonth ? (
                <button type="button" className="btn btn-soft btn-sm" onClick={() => void load(currentMonth)} disabled={loading}>
                  This month
                </button>
              ) : null}
            </div>
            <div className="date-caption">
              <strong>{formatMonthLabel(data.month)}</strong>
              <span>Times in {timezoneLabel(data.timezone)}</span>
            </div>
          </section>

          {error ? <div className="inline-error">{error}</div> : null}

          <section className="summary-strip" aria-label="Monthly summary">
            <div className="summary-item">
              <span className="summary-icon tone-green">
                <CalendarDays size={20} />
              </span>
              <div>
                <span>Days present</span>
                <strong>{data.summary.presentDays}</strong>
              </div>
            </div>
            <div className="summary-item">
              <span className="summary-icon tone-blue">
                <Timer size={20} />
              </span>
              <div>
                <span>Hours worked</span>
                <strong>{(data.summary.workedSeconds / 3600).toFixed(1)}h</strong>
              </div>
            </div>
            <div className="summary-item">
              <span className="summary-icon tone-amber">
                <Umbrella size={20} />
              </span>
              <div>
                <span>Approved leave days</span>
                <strong>{data.summary.leaveDays}</strong>
              </div>
            </div>
          </section>

          <section className="card att-card" aria-label={`Attendance for ${data.monthLabel}`} aria-busy={loading}>
            {data.rows.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No attendance records for this month"
                text="When you clock in on your first workday, it will show up here with your hours and breaks."
              />
            ) : (
              <>
                <div className="att-row att-head" aria-hidden="true">
                  <span>Day</span>
                  <span>Clock in</span>
                  <span>Clock out</span>
                  <span>Break</span>
                  <span>Worked</span>
                  <span>Status</span>
                </div>
                <div className={cx('att-body', loading && 'is-busy')}>
                  {data.rows.map((row) => (
                    <div className="att-row" key={row.id}>
                      <div className="att-person">
                        <span className="date-tile">
                          <strong>{dayOfMonth(row.workDate)}</strong>
                          <small>{weekdayShort(row.workDate)}</small>
                        </span>
                        <div>
                          <strong>{formatDateOnly(row.workDate, { weekday: true, month: 'long', day: 'numeric' })}</strong>
                          <span>{row.workDate}</span>
                        </div>
                      </div>
                      <div className="att-cell" data-label="Clock in">
                        <strong>{formatTime(row.clockIn, data.timezone)}</strong>
                      </div>
                      <div className="att-cell" data-label="Clock out">
                        <strong>{row.clockOut ? formatTime(row.clockOut, data.timezone) : '—'}</strong>
                      </div>
                      <div className="att-cell" data-label="Break">
                        <strong>{formatDuration(row.breakSeconds)}</strong>
                      </div>
                      <div className="att-cell" data-label="Worked">
                        <strong>{formatDuration(row.workedSeconds)}</strong>
                      </div>
                      <div className="att-status">
                        <AttendanceStatusBadge status={row.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          <p className="time-note">Break time is not counted as work time. Recent months can be viewed at any time.</p>
        </>
      ) : null}
    </>
  );
}
