'use client';

import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  Clock3,
  Coffee,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  Square,
  Timer,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { Toast, type ToastState } from '@/components/Toast';
import {
  AttendanceStatusBadge,
  EmptyState,
  ErrorPanel,
  LeaveStatusBadge,
  PageHeader,
  PageLoader,
} from '@/components/ui';
import {
  enrichAttendance,
  type EnrichedAttendance,
} from '@/lib/attendance';
import { apiFetch, cx, errorMessage } from '@/lib/client';
import {
  dayOfMonth,
  formatDateLong,
  formatDateOnly,
  formatDuration,
  formatStopwatch,
  formatTime,
  formatTimeWithSeconds,
  timezoneLabel,
  weekdayShort,
} from '@/lib/dates';
import { greetingForHour } from '@/lib/format';
import type { LeaveRequest } from '@/lib/leave';

type Profile = {
  id: number;
  name: string;
  email: string;
  jobTitle: string;
  phone: string;
  monthlySalary: number;
  joinedAt: string;
  active: boolean;
};

type OverviewData = {
  profile: Profile;
  today: string;
  month: string;
  monthLabel: string;
  timezone: string;
  now: string;
  todayAttendance: EnrichedAttendance | null;
  monthSummary: { presentDays: number; workedSeconds: number; leaveDays: number };
  recentAttendance: EnrichedAttendance[];
  leaves: LeaveRequest[];
  leaveCounts: { pending: number; approved: number };
};

type ActionName = 'clock-in' | 'clock-out' | 'break-start' | 'break-end';

const ACTIONS: Record<ActionName, { url: string; fallback: string }> = {
  'clock-in': { url: '/api/staff/clock-in', fallback: 'You are clocked in.' },
  'clock-out': { url: '/api/staff/clock-out', fallback: 'You are clocked out.' },
  'break-start': { url: '/api/staff/breaks/start', fallback: 'Break started.' },
  'break-end': { url: '/api/staff/breaks/end', fallback: 'Break ended.' },
};

function leaveRange(leave: LeaveRequest): string {
  if (leave.startDate === leave.endDate) {
    return formatDateOnly(leave.startDate, { month: 'short', day: 'numeric', year: true });
  }
  return `${formatDateOnly(leave.startDate, { month: 'short', day: 'numeric' })} – ${formatDateOnly(leave.endDate, { month: 'short', day: 'numeric', year: true })}`;
}

export function TodayClient() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [busyAction, setBusyAction] = useState<ActionName | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const next = await apiFetch<OverviewData>('/api/staff/overview');
      setData(next);
      setNowMs(Date.now());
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

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  async function runAction(action: ActionName) {
    if (busyAction) return;
    setBusyAction(action);
    try {
      const result = await apiFetch<{ message?: string }>(ACTIONS[action].url, { method: 'POST' });
      setToast({ type: 'success', message: result.message || ACTIONS[action].fallback });
      await load(true);
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyAction(null);
    }
  }

  if (loading && !data) {
    return (
      <>
        <PageHeader eyebrow="My day" title="Your workday" />
        <PageLoader label="Getting your day ready…" />
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        <PageHeader eyebrow="My day" title="Your workday" />
        <ErrorPanel message={error} onRetry={() => void load()} />
      </>
    );
  }

  if (!data) return null;

  const liveToday = data.todayAttendance ? enrichAttendance(data.todayAttendance, nowMs) : null;
  const status = liveToday?.status || null;
  const openBreak = liveToday?.openBreak || null;
  const breakElapsed = openBreak
    ? Math.max(0, Math.floor((nowMs - new Date(openBreak.startedAt).getTime()) / 1000))
    : 0;

  const hour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: data.timezone, hour: 'numeric', hour12: false }).format(new Date())
  );
  const firstName = data.profile.name.split(' ')[0] || 'there';
  const greeting = greetingForHour(hour % 24);

  const statusLine =
    status === 'working'
      ? `You clocked in at ${formatTime(liveToday?.clockIn, data.timezone)}.`
      : status === 'on_break'
        ? 'Your work timer is paused while you take a break.'
        : status === 'completed'
          ? `You clocked out at ${formatTime(liveToday?.clockOut, data.timezone)}. Your day is complete.`
          : 'Clock in when you are ready to start your workday.';

  return (
    <>
      <PageHeader
        eyebrow="My day"
        title={`${greeting}, ${firstName}.`}
        subtitle="Clock in, take a break, and see your month at a glance."
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void load(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw size={17} className={refreshing ? 'spin' : undefined} /> Refresh
        </button>
      </PageHeader>

      {error ? <div className="inline-error">{error}</div> : null}

      <section className={cx('clock-card', status === 'on_break' && 'clock-card-break')}>
        <div className="clock-glow clock-glow-one" aria-hidden="true" />
        <div className="clock-glow clock-glow-two" aria-hidden="true" />
        <div className="clock-main">
          <div className="clock-head">
            <span className={cx('clock-pill', status && `clock-pill-${status}`)}>
              {status === 'working' ? (
                <>
                  <span className="pulse-dot" /> On the clock
                </>
              ) : status === 'on_break' ? (
                <>
                  <Coffee size={15} /> On break
                </>
              ) : status === 'completed' ? (
                <>
                  <CalendarCheck2 size={15} /> Day complete
                </>
              ) : (
                <>
                  <Clock3 size={15} /> Not clocked in
                </>
              )}
            </span>
            <span className="clock-date">{formatDateLong(data.today)}</span>
          </div>

          <p className="clock-label">
            {status === 'completed' ? 'Total worked today' : status === 'on_break' ? 'Work time so far' : 'Work timer'}
          </p>
          <div className="clock-timer" aria-live="off">
            {liveToday ? formatStopwatch(liveToday.workedSeconds) : '00:00:00'}
          </div>
          <p className="clock-sub">{statusLine}</p>

          {openBreak ? (
            <div className="on-break-strip">
              <Coffee size={17} />
              <span>Break running</span>
              <strong>{formatStopwatch(breakElapsed)}</strong>
            </div>
          ) : null}

          <div className="clock-actions">
            {!liveToday ? (
              <button
                type="button"
                className="btn btn-on-dark btn-lg"
                onClick={() => void runAction('clock-in')}
                disabled={Boolean(busyAction)}
              >
                <LogIn size={19} /> {busyAction === 'clock-in' ? 'Clocking in…' : 'Clock in now'}
              </button>
            ) : status === 'working' ? (
              <>
                <button
                  type="button"
                  className="btn btn-on-dark btn-lg"
                  onClick={() => void runAction('clock-out')}
                  disabled={Boolean(busyAction)}
                >
                  <LogOut size={19} /> {busyAction === 'clock-out' ? 'Clocking out…' : 'Clock out'}
                </button>
                <button
                  type="button"
                  className="btn btn-on-dark-ghost btn-lg"
                  onClick={() => void runAction('break-start')}
                  disabled={Boolean(busyAction)}
                >
                  <Coffee size={19} /> {busyAction === 'break-start' ? 'Starting…' : 'Start break'}
                </button>
              </>
            ) : status === 'on_break' ? (
              <>
                <button
                  type="button"
                  className="btn btn-on-dark-amber btn-lg"
                  onClick={() => void runAction('break-end')}
                  disabled={Boolean(busyAction)}
                >
                  <Play size={19} /> {busyAction === 'break-end' ? 'Ending…' : 'End break & resume'}
                </button>
                <button type="button" className="btn btn-on-dark-ghost btn-lg" disabled title="End your break first">
                  <Square size={17} /> Clock out
                </button>
              </>
            ) : (
              <div className="clock-done-note">
                <CalendarCheck2 size={18} />
                <span>You worked {formatDuration(liveToday?.workedSeconds || 0)} today. See you next time!</span>
              </div>
            )}
          </div>
          {status === 'working' ? (
            <p className="clock-hint">Going for a break? Start it first. Going home? Clock out ends any running break.</p>
          ) : status === 'on_break' ? (
            <p className="clock-hint">End your break first, then you can clock out for the day.</p>
          ) : null}
        </div>

        <div className="clock-side">
          <span className="clock-now-label">Right now</span>
          <strong className="clock-now">{formatTimeWithSeconds(new Date(nowMs), data.timezone)}</strong>
          <span className="clock-zone">{timezoneLabel(data.timezone)} time</span>

          <div className="clock-side-stats">
            <div>
              <span>Break time</span>
              <strong>{liveToday ? formatDuration(liveToday.breakSeconds) : '—'}</strong>
            </div>
            <div>
              <span>Breaks today</span>
              <strong>{liveToday ? liveToday.breaks.length : 0}</strong>
            </div>
          </div>

          <div className="clock-profile">
            <Avatar name={data.profile.name} seed={data.profile.id} size="sm" />
            <div>
              <strong>{data.profile.name}</strong>
              <span>{data.profile.jobTitle}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="summary-strip" aria-label={`${data.monthLabel} summary`}>
        <div className="summary-item">
          <span className="summary-icon tone-green">
            <CalendarCheck2 size={20} />
          </span>
          <div>
            <span>Days present · {data.monthLabel}</span>
            <strong>{data.monthSummary.presentDays}</strong>
          </div>
        </div>
        <div className="summary-item">
          <span className="summary-icon tone-blue">
            <Timer size={20} />
          </span>
          <div>
            <span>Hours worked · {data.monthLabel}</span>
            <strong>{(data.monthSummary.workedSeconds / 3600).toFixed(1)}h</strong>
          </div>
        </div>
        <div className="summary-item">
          <span className="summary-icon tone-amber">
            <CalendarDays size={20} />
          </span>
          <div>
            <span>Approved leave days</span>
            <strong>{data.monthSummary.leaveDays}</strong>
          </div>
        </div>
      </section>

      <div className="staff-home-grid">
        <section className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Recent attendance</h2>
              <p>Your latest workdays this month</p>
            </div>
            <Link href="/staff/attendance" className="text-link">
              View all <ArrowRight size={15} />
            </Link>
          </div>

          {data.recentAttendance.length === 0 ? (
            <EmptyState
              icon={Clock3}
              title="No workdays yet"
              text="Clock in above and your first workday will show up here."
            />
          ) : (
            <div className="my-att-list">
              {data.recentAttendance.map((row) => (
                <div className="my-att-row" key={row.id}>
                  <span className="date-tile">
                    <strong>{dayOfMonth(row.workDate)}</strong>
                    <small>{weekdayShort(row.workDate)}</small>
                  </span>
                  <div className="my-att-info">
                    <strong>{formatDateOnly(row.workDate, { weekday: true, month: 'long', day: 'numeric' })}</strong>
                    <span>
                      {formatTime(row.clockIn, data.timezone)} – {row.clockOut ? formatTime(row.clockOut, data.timezone) : 'now'}
                      {' · '}
                      {formatDuration(row.workedSeconds)} worked
                    </span>
                  </div>
                  <AttendanceStatusBadge status={row.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Leave requests</h2>
              <p>
                {data.leaveCounts.pending} pending · {data.leaveCounts.approved} approved
              </p>
            </div>
            <Link href="/staff/leave" className="text-link">
              View all <ArrowRight size={15} />
            </Link>
          </div>

          {data.leaves.length === 0 ? (
            <EmptyState
              icon={CalendarCheck2}
              title="No leave requests yet"
              text="Need a day off? Send a request and your admin will review it."
              tone="amber"
            >
              <Link href="/staff/leave" className="btn btn-soft">
                Request leave
              </Link>
            </EmptyState>
          ) : (
            <>
              <div className="my-leave-list">
                {data.leaves.slice(0, 3).map((leave) => (
                  <div className="my-leave-row" key={leave.id}>
                    <div>
                      <strong>{leave.leaveType} leave</strong>
                      <span>
                        {leaveRange(leave)} · {leave.workingDays} {leave.workingDays === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                    <LeaveStatusBadge status={leave.status} />
                  </div>
                ))}
              </div>
              <Link href="/staff/leave" className="btn btn-soft btn-full">
                Request leave <ArrowRight size={16} />
              </Link>
            </>
          )}
        </section>
      </div>
    </>
  );
}
