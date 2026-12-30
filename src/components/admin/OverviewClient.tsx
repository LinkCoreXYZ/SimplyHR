'use client';

import {
  ArrowRight,
  CalendarCheck2,
  Coffee,
  RefreshCw,
  UsersRound,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import {
  AttendanceStatusBadge,
  Badge,
  EmptyState,
  ErrorPanel,
  PageHeader,
  PageLoader,
} from '@/components/ui';
import type { EnrichedAttendance } from '@/lib/attendance';
import { apiFetch, errorMessage } from '@/lib/client';
import {
  formatDateLong,
  formatDateOnly,
  formatTime,
  timezoneLabel,
} from '@/lib/dates';
import { greetingForHour, money } from '@/lib/format';
import type { LeaveRequest } from '@/lib/leave';

type TeamRow = {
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

type OverviewData = {
  adminName: string;
  today: string;
  timezone: string;
  now: string;
  stats: {
    totalStaff: number;
    present: number;
    onBreak: number;
    onLeave: number;
    notIn: number;
    pendingLeaves: number;
  };
  team: TeamRow[];
  pendingLeaves: LeaveRequest[];
  payroll: {
    month: string;
    monthLabel: string;
    employeeCount: number;
    totalNet: number;
    totalBase: number;
    totalAbsenceDeduction: number;
    totalWorkingDays: number;
  };
};

function leaveRange(leave: LeaveRequest): string {
  if (leave.startDate === leave.endDate) {
    return formatDateOnly(leave.startDate, { year: false });
  }
  return `${formatDateOnly(leave.startDate, { year: false })} – ${formatDateOnly(leave.endDate, { year: false })}`;
}

export function OverviewClient() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const next = await apiFetch<OverviewData>('/api/admin/overview');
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

  if (loading && !data) {
    return (
      <>
        <PageHeader eyebrow="Admin overview" title="Your team at a glance" />
        <PageLoader label="Gathering today’s numbers…" />
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        <PageHeader eyebrow="Admin overview" title="Your team at a glance" />
        <ErrorPanel message={error} onRetry={() => void load()} />
      </>
    );
  }

  if (!data) return null;

  const firstName = data.adminName.split(' ')[0] || 'Admin';
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: data.timezone, hour: 'numeric', hour12: false }).format(new Date())
  );
  const greeting = greetingForHour(hour % 24);
  const teamPreview = data.team.slice(0, 8);
  const hasMoreTeam = data.team.length > teamPreview.length;

  return (
    <>
      <PageHeader
        eyebrow="Admin overview"
        title={`${greeting}, ${firstName}.`}
        subtitle={`Here is how your team is doing on ${formatDateLong(data.today)}.`}
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void load(true)}
          disabled={refreshing}
        >
          <RefreshCw size={17} className={refreshing ? 'spin' : undefined} />
          Refresh
        </button>
        <Link href="/admin/staff" className="btn btn-primary">
          <UsersRound size={17} />
          Manage team
        </Link>
      </PageHeader>

      {error ? <div className="inline-error">{error}</div> : null}

      <section className="stats-grid stats-grid-four" aria-label="Today at a glance">
        <article className="stat-card stat-blue">
          <div className="stat-top">
            <span className="stat-icon">
              <UsersRound size={21} />
            </span>
            <span className="stat-label">Team members</span>
          </div>
          <strong className="stat-value">{data.stats.totalStaff}</strong>
          <p className="stat-foot">Active staff accounts</p>
        </article>

        <article className="stat-card stat-green">
          <div className="stat-top">
            <span className="stat-icon">
              <CalendarCheck2 size={21} />
            </span>
            <span className="stat-label">In today</span>
          </div>
          <strong className="stat-value">
            {data.stats.present}
            <small> / {data.stats.totalStaff}</small>
          </strong>
          <p className="stat-foot">
            {data.stats.onLeave} on leave · {data.stats.notIn} not in yet
          </p>
        </article>

        <article className="stat-card stat-amber">
          <div className="stat-top">
            <span className="stat-icon">
              <Coffee size={21} />
            </span>
            <span className="stat-label">On break</span>
          </div>
          <strong className="stat-value">{data.stats.onBreak}</strong>
          <p className="stat-foot">Taking a pause right now</p>
        </article>

        <article className="stat-card stat-red">
          <div className="stat-top">
            <span className="stat-icon">
              <CalendarCheck2 size={21} />
            </span>
            <span className="stat-label">Pending leave</span>
          </div>
          <strong className="stat-value">{data.stats.pendingLeaves}</strong>
          <p className="stat-foot">
            {data.stats.pendingLeaves === 0 ? 'Nothing needs your review' : 'Waiting for your review'}
          </p>
        </article>
      </section>

      <div className="overview-grid">
        <section className="card card-pad team-today-card">
          <div className="card-head">
            <div>
              <h2>Today’s team</h2>
              <p>Live clock-in status for {formatDateOnly(data.today, { weekday: true, month: 'long' })}</p>
            </div>
            <Link href="/admin/attendance" className="text-link">
              Full attendance <ArrowRight size={15} />
            </Link>
          </div>

          {data.team.length === 0 ? (
            <EmptyState
              icon={UsersRound}
              title="No staff yet"
              text="Add your first team member. Their login and time clock will be ready right away."
            >
              <Link href="/admin/staff" className="btn btn-primary">
                Add staff
              </Link>
            </EmptyState>
          ) : (
            <div className="team-list">
              {teamPreview.map((person) => (
                <div className="team-row" key={person.employeeId}>
                  <Avatar name={person.name} seed={person.employeeId} />
                  <div className="team-person">
                    <strong>{person.name}</strong>
                    <span>{person.jobTitle}</span>
                  </div>
                  <div className="team-time">
                    {person.attendance ? (
                      <>
                        <strong>{formatTime(person.attendance.clockIn, data.timezone)}</strong>
                        <span>
                          {person.attendance.clockOut
                            ? `Out ${formatTime(person.attendance.clockOut, data.timezone)}`
                            : 'Clocked in'}
                        </span>
                      </>
                    ) : (
                      <>
                        <strong>—</strong>
                        <span>{person.onLeave ? 'Approved leave' : 'No clock-in'}</span>
                      </>
                    )}
                  </div>
                  <div className="team-status">
                    <AttendanceStatusBadge status={person.status} />
                  </div>
                </div>
              ))}
              {hasMoreTeam ? (
                <Link href="/admin/attendance" className="team-more">
                  View all {data.team.length} team members <ArrowRight size={15} />
                </Link>
              ) : null}
            </div>
          )}
        </section>

        <div className="overview-side">
          <section className="card card-pad">
            <div className="card-head">
              <div>
                <h2>Pending leave</h2>
                <p>Requests waiting for a decision</p>
              </div>
              {data.pendingLeaves.length > 0 ? (
                <Badge tone="pending">{data.stats.pendingLeaves}</Badge>
              ) : null}
            </div>

            {data.pendingLeaves.length === 0 ? (
              <EmptyState
                icon={CalendarCheck2}
                title="All clear"
                text="There are no leave requests waiting for you."
                tone="green"
              />
            ) : (
              <>
                <div className="pending-list">
                  {data.pendingLeaves.map((leave) => (
                    <div className="pending-item" key={leave.id}>
                      <Avatar name={leave.employeeName || 'Staff'} seed={leave.employeeId} size="sm" />
                      <div className="pending-text">
                        <strong>{leave.employeeName}</strong>
                        <span>
                          {leave.leaveType} leave · {leaveRange(leave)}
                        </span>
                      </div>
                      <span className="pending-days">{leave.workingDays}d</span>
                    </div>
                  ))}
                </div>
                <Link href="/admin/leaves" className="btn btn-soft btn-full">
                  Review requests <ArrowRight size={16} />
                </Link>
              </>
            )}
          </section>

          <section className="payroll-snapshot">
            <div className="snapshot-glow" aria-hidden="true" />
            <div className="snapshot-head">
              <span className="snapshot-icon">
                <WalletCards size={19} />
              </span>
              <span>{data.payroll.monthLabel} payroll preview</span>
            </div>
            <strong className="snapshot-amount">{money(data.payroll.totalNet)}</strong>
            <p className="snapshot-note">
              Estimated net pay for {data.payroll.employeeCount}{' '}
              {data.payroll.employeeCount === 1 ? 'person' : 'people'} · {data.payroll.totalWorkingDays} working days
            </p>
            <div className="snapshot-split">
              <div>
                <span>Base salary</span>
                <strong>{money(data.payroll.totalBase)}</strong>
              </div>
              <div>
                <span>Absence deduction</span>
                <strong>−{money(data.payroll.totalAbsenceDeduction)}</strong>
              </div>
            </div>
            <Link href="/admin/payroll" className="snapshot-link">
              Open salary sheet <ArrowRight size={16} />
            </Link>
          </section>

          <p className="time-note">
            Times shown in {timezoneLabel(data.timezone)} time.
          </p>
        </div>
      </div>
    </>
  );
}
