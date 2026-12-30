'use client';

import {
  CalendarCheck2,
  CalendarDays,
  Check,
  MessageSquareText,
  RefreshCw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import { Toast, type ToastState } from '@/components/Toast';
import {
  Badge,
  EmptyState,
  ErrorPanel,
  LeaveStatusBadge,
  PageHeader,
  PageLoader,
} from '@/components/ui';
import { apiFetch, cx, errorMessage } from '@/lib/client';
import { formatDateOnly, formatDateFromIso, formatTime } from '@/lib/dates';
import type { LeaveRequest } from '@/lib/leave';

type Filter = 'pending' | 'approved' | 'rejected' | 'all';

type LeavesData = {
  requests: LeaveRequest[];
  counts: { pending: number; approved: number; rejected: number };
  timezone: string;
};

type Decision = { leave: LeaveRequest; status: 'approved' | 'rejected' };

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All requests' },
];

const TYPE_TONES: Record<string, string> = {
  Annual: 'blue',
  Sick: 'red',
  Casual: 'amber',
  Unpaid: 'neutral',
  Other: 'purple',
};

function rangeLabel(leave: LeaveRequest): string {
  if (leave.startDate === leave.endDate) {
    return formatDateOnly(leave.startDate, { weekday: true, month: 'short', day: 'numeric', year: true });
  }
  return `${formatDateOnly(leave.startDate, { weekday: true, month: 'short', day: 'numeric' })} – ${formatDateOnly(leave.endDate, { weekday: true, month: 'short', day: 'numeric', year: true })}`;
}

export function LeavesClient() {
  const [data, setData] = useState<LeavesData | null>(null);
  const [filter, setFilter] = useState<Filter>('pending');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const [paidLeave, setPaidLeave] = useState(false);
  const [decisionError, setDecisionError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (nextFilter: Filter, quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const next = await apiFetch<LeavesData>(`/api/admin/leaves?status=${nextFilter}`);
      setData(next);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  function openDecision(leave: LeaveRequest, status: 'approved' | 'rejected') {
    setDecision({ leave, status });
    setNote('');
    setPaidLeave(false);
    setDecisionError('');
  }

  function closeDecision() {
    if (saving) return;
    setDecision(null);
  }

  async function confirmDecision() {
    if (!decision || saving) return;
    setSaving(true);
    setDecisionError('');
    try {
      const result = await apiFetch<{ message: string }>(`/api/admin/leaves/${decision.leave.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: decision.status, adminNote: note, paid: decision.status === 'approved' ? paidLeave : false }),
      });
      setToast({ type: 'success', message: result.message });
      setDecision(null);
      setSaving(false);
      await load(filter, true);
    } catch (err) {
      setDecisionError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Leave"
        title="Leave requests"
        subtitle="Approve time off with context. Staff see your decision right away."
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void load(filter, true)}
          disabled={refreshing || loading}
        >
          <RefreshCw size={17} className={refreshing ? 'spin' : undefined} /> Refresh
        </button>
      </PageHeader>

      <div className="filter-tabs" role="tablist" aria-label="Filter leave requests">
        {FILTERS.map((item) => {
          const count =
            item.value === 'all'
              ? data
                ? data.counts.pending + data.counts.approved + data.counts.rejected
                : 0
              : data?.counts[item.value] ?? 0;
          const active = filter === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={cx('filter-tab', active && 'active')}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span className="filter-count">{count}</span>
            </button>
          );
        })}
      </div>

      {loading && !data ? (
        <PageLoader label="Loading leave requests…" />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={() => void load(filter)} />
      ) : data ? (
        <>
          {error ? <div className="inline-error">{error}</div> : null}

          {data.requests.length === 0 ? (
            <div className="card card-pad">
              <EmptyState
                icon={CalendarCheck2}
                title={filter === 'pending' ? 'No requests waiting' : 'Nothing here yet'}
                text={
                  filter === 'pending'
                    ? 'You are all caught up. New staff leave requests will appear here.'
                    : 'There are no leave requests with this status.'
                }
                tone={filter === 'pending' ? 'green' : 'blue'}
              />
            </div>
          ) : (
            <section className="leave-list" aria-label="Leave requests" aria-busy={loading}>
              {data.requests.map((leave) => (
                <article className={cx('card leave-card', loading && 'is-busy')} key={leave.id}>
                  <div className="leave-card-head">
                    <div className="leave-person">
                      <Avatar name={leave.employeeName || 'Staff'} seed={leave.employeeId} />
                      <div>
                        <h2>{leave.employeeName}</h2>
                        <p>{leave.jobTitle}</p>
                      </div>
                    </div>
                    <LeaveStatusBadge status={leave.status} />
                  </div>

                  <div className="leave-facts">
                    <Badge tone={TYPE_TONES[leave.leaveType] || 'neutral'}>{leave.leaveType} leave</Badge>
                    {leave.status === 'approved' && leave.paid ? <Badge tone="green">Paid</Badge> : null}
                    <span className="leave-dates">
                      <CalendarDays size={16} />
                      {rangeLabel(leave)}
                    </span>
                    <span className="leave-days">
                      {leave.workingDays} {leave.workingDays === 1 ? 'working day' : 'working days'}
                    </span>
                  </div>

                  <div className="leave-reason">
                    <span>Reason</span>
                    <p>{leave.reason}</p>
                  </div>

                  {leave.adminNote ? (
                    <div className="leave-admin-note">
                      <MessageSquareText size={16} />
                      <div>
                        <span>Your note</span>
                        <p>{leave.adminNote}</p>
                      </div>
                    </div>
                  ) : null}

                  <div className="leave-card-foot">
                    <span className="leave-requested">
                      Requested {formatDateFromIso(leave.createdAt, data.timezone)} at{' '}
                      {formatTime(leave.createdAt, data.timezone)}
                    </span>
                    {leave.status === 'pending' ? (
                      <div className="leave-actions">
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={() => openDecision(leave, 'rejected')}
                        >
                          <X size={16} /> Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => openDecision(leave, 'approved')}
                        >
                          <Check size={16} /> Approve
                        </button>
                      </div>
                    ) : leave.reviewedAt ? (
                      <span className="leave-reviewed">
                        Reviewed {formatDateFromIso(leave.reviewedAt, data.timezone)}
                      </span>
                    ) : null}
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      ) : null}

      <Modal
        open={Boolean(decision)}
        onClose={closeDecision}
        title={decision?.status === 'approved' ? 'Approve this leave?' : 'Reject this leave?'}
        subtitle={
          decision
            ? `${decision.leave.employeeName} · ${rangeLabel(decision.leave)} · ${decision.leave.workingDays} working ${decision.leave.workingDays === 1 ? 'day' : 'days'}`
            : undefined
        }
        size="sm"
      >
        {decision ? (
          <div className="form-stack">
            {decisionError ? <div className="form-alert" role="alert">{decisionError}</div> : null}
            <div className="decision-summary">
              <Badge tone={TYPE_TONES[decision.leave.leaveType] || 'neutral'}>{decision.leave.leaveType} leave</Badge>
              <p>{decision.leave.reason}</p>
            </div>
            <div className="field">
              <label htmlFor="leave-admin-note">Note for the staff member (optional)</label>
              <textarea
                id="leave-admin-note"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={
                  decision.status === 'approved'
                    ? 'e.g. Enjoy your time off!'
                    : 'e.g. Please pick a date that works for the team.'
                }
              />
              <small className="field-hint">This note appears on their leave request.</small>
            </div>
            {decision.status === 'approved' ? (
              <label className="checkbox-row" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="checkbox"
                  checked={paidLeave}
                  onChange={(event) => setPaidLeave(event.target.checked)}
                  disabled={saving}
                />
                <span>Paid leave (count it as paid time off)</span>
              </label>
            ) : null}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={closeDecision} disabled={saving}>
                Cancel
              </button>
              <button
                type="button"
                className={decision.status === 'approved' ? 'btn btn-success' : 'btn btn-danger'}
                onClick={() => void confirmDecision()}
                disabled={saving}
              >
                {saving
                  ? 'Saving…'
                  : decision.status === 'approved'
                    ? 'Approve leave'
                    : 'Reject leave'}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
