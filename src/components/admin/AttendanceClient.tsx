'use client';

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Coffee,
  RefreshCw,
  UsersRound,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import {
  AttendanceStatusBadge,
  EmptyState,
  ErrorPanel,
  PageHeader,
  PageLoader,
} from '@/components/ui';
import type { EnrichedAttendance } from '@/lib/attendance';
import { apiFetch, errorMessage } from '@/lib/client';
import {
  addDays,
  formatDateLong,
  formatDuration,
  formatTime,
  timezoneLabel,
} from '@/lib/dates';

type AttendancePerson = {
  employeeId: number;
  name: string;
  email: string;
  jobTitle: string;
  joinedAt: string;
  active: boolean;
  attendance: EnrichedAttendance | null;
  onLeave: boolean;
  status: 'working' | 'on_break' | 'completed' | 'on_leave' | 'absent' | 'not_in';
};

type AttendanceData = {
  date: string;
  today: string;
  timezone: string;
  now: string;
  rows: AttendancePerson[];
  stats: { present: number; onBreak: number; onLeave: number; notIn: number };
};

export function AttendanceClient() {
  const [data, setData] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (date?: string, quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const query = date ? `?date=${encodeURIComponent(date)}` : '';
      const next = await apiFetch<AttendanceData>(`/api/admin/attendance${query}`);
      setData(next);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function goToDate(date: string) {
    if (!data || !date || date > data.today) return;
    void load(date);
  }

  const date = data?.date || '';
  const today = data?.today || '';
  const isToday = date === today;
  const absentLabel = isToday ? 'Not in yet' : 'Absent';

  return (
    <>
      <PageHeader
        eyebrow="Attendance"
        title="Who’s on the clock?"
        subtitle="See clock-in times, breaks, and worked hours for any day."
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void load(date || undefined, true)}
          disabled={refreshing || loading}
        >
          <RefreshCw size={17} className={refreshing ? 'spin' : undefined} /> Refresh
        </button>
      </PageHeader>

      {loading && !data ? (
        <PageLoader label="Loading attendance…" />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={() => void load()} />
      ) : data ? (
        <>
          <section className="card date-toolbar" aria-label="Choose a date">
            <div className="date-nav">
              <button
                type="button"
                className="icon-btn icon-btn-bordered"
                onClick={() => goToDate(addDays(date, -1))}
                aria-label="Previous day"
                disabled={loading}
              >
                <ChevronLeft size={19} />
              </button>
              <label className="date-input-wrap">
                <CalendarDays size={18} />
                <input
                  type="date"
                  value={date}
                  max={today}
                  onChange={(event) => goToDate(event.target.value)}
                  aria-label="Attendance date"
                />
              </label>
              <button
                type="button"
                className="icon-btn icon-btn-bordered"
                onClick={() => goToDate(addDays(date, 1))}
                aria-label="Next day"
                disabled={loading || date >= today}
              >
                <ChevronRight size={19} />
              </button>
              {!isToday ? (
                <button type="button" className="btn btn-soft btn-sm" onClick={() => goToDate(today)} disabled={loading}>
                  Today
                </button>
              ) : null}
            </div>
            <div className="date-caption">
              <strong>{isToday ? 'Today · ' : ''}{formatDateLong(date)}</strong>
              <span>Times in {timezoneLabel(data.timezone)}</span>
            </div>
          </section>

          {error ? <div className="inline-error">{error}</div> : null}

          <section className="stats-grid stats-grid-four" aria-label="Attendance summary">
            <article className="stat-card stat-green stat-compact">
              <div className="stat-top">
                <span className="stat-icon"><UsersRound size={20} /></span>
                <span className="stat-label">Present</span>
              </div>
              <strong className="stat-value">{data.stats.present}</strong>
              <p className="stat-foot">Clocked in on this day</p>
            </article>
            <article className="stat-card stat-amber stat-compact">
              <div className="stat-top">
                <span className="stat-icon"><Coffee size={20} /></span>
                <span className="stat-label">On break</span>
              </div>
              <strong className="stat-value">{data.stats.onBreak}</strong>
              <p className="stat-foot">Break timer running</p>
            </article>
            <article className="stat-card stat-blue stat-compact">
              <div className="stat-top">
                <span className="stat-icon"><CalendarDays size={20} /></span>
                <span className="stat-label">On leave</span>
              </div>
              <strong className="stat-value">{data.stats.onLeave}</strong>
              <p className="stat-foot">Approved leave</p>
            </article>
            <article className="stat-card stat-red stat-compact">
              <div className="stat-top">
                <span className="stat-icon"><Clock3 size={20} /></span>
                <span className="stat-label">{absentLabel}</span>
              </div>
              <strong className="stat-value">{data.stats.notIn}</strong>
              <p className="stat-foot">{isToday ? 'No clock-in yet' : 'No clock-in and no approved leave'}</p>
            </article>
          </section>

          <section className="card att-card" aria-label={`Attendance for ${formatDateLong(date)}`} aria-busy={loading}>
            {data.rows.length === 0 ? (
              <EmptyState
                icon={UsersRound}
                title="No team members on this date"
                text="No one had joined the team yet, or there are no staff records for this day."
              />
            ) : (
              <>
                <div className="att-row att-head" aria-hidden="true">
                  <span>Team member</span>
                  <span>Clock in</span>
                  <span>Clock out</span>
                  <span>Break time</span>
                  <span>Worked</span>
                  <span>Status</span>
                </div>
                <div className={loading ? 'att-body is-busy' : 'att-body'}>
                  {data.rows.map((person) => {
                    const attendance = person.attendance;
                    return (
                      <div className="att-row" key={person.employeeId}>
                        <div className="att-person">
                          <Avatar name={person.name} seed={person.employeeId} />
                          <div>
                            <strong>{person.name}</strong>
                            <span>
                              {person.jobTitle}
                              {!person.active ? ' · Paused' : ''}
                            </span>
                          </div>
                        </div>
                        <div className="att-cell" data-label="Clock in">
                          <strong>{attendance ? formatTime(attendance.clockIn, data.timezone) : '—'}</strong>
                        </div>
                        <div className="att-cell" data-label="Clock out">
                          <strong>
                            {attendance?.clockOut ? formatTime(attendance.clockOut, data.timezone) : '—'}
                          </strong>
                        </div>
                        <div className="att-cell" data-label="Break time">
                          <strong>{attendance ? formatDuration(attendance.breakSeconds) : '—'}</strong>
                        </div>
                        <div className="att-cell" data-label="Worked">
                          <strong>{attendance ? formatDuration(attendance.workedSeconds) : '—'}</strong>
                        </div>
                        <div className="att-status">
                          <AttendanceStatusBadge status={person.status} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <p className="time-note">
            “Absent” is marked for past working days with no clock-in and no approved leave. Break time does not reduce
            worked hours.
          </p>
        </>
      ) : null}
    </>
  );
}
