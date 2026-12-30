'use client';

import {
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  Plus,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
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
import {
  countWeekdaysForLeave,
  formatDateFromIso,
  formatDateOnly,
  formatTime,
  isValidDateStr,
} from '@/lib/dates';
import type { LeaveRequest } from '@/lib/leave';

type Filter = 'all' | 'pending' | 'approved' | 'rejected';

type LeaveData = {
  requests: LeaveRequest[];
  counts: { pending: number; approved: number; rejected: number };
  leaveTypes: string[];
  today: string;
  timezone: string;
};

type LeaveForm = {
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
};

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const TYPE_TONES: Record<string, string> = {
  Annual: 'blue',
  Sick: 'red',
  Casual: 'amber',
  Personal: 'purple',
  Other: 'neutral',
};

function rangeLabel(leave: LeaveRequest): string {
  if (leave.startDate === leave.endDate) {
    return formatDateOnly(leave.startDate, { weekday: true, month: 'short', day: 'numeric', year: true });
  }
  return `${formatDateOnly(leave.startDate, { weekday: true, month: 'short', day: 'numeric' })} – ${formatDateOnly(leave.endDate, { weekday: true, month: 'short', day: 'numeric', year: true })}`;
}

export function StaffLeaveClient() {
  const [data, setData] = useState<LeaveData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [toast, setToast] = useState<ToastState>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<LeaveForm>({ leaveType: 'Annual', startDate: '', endDate: '', reason: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setError('');
    try {
      const next = await apiFetch<LeaveData>('/api/staff/leaves');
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

  const filtered = useMemo(() => {
    if (!data) return [];
    if (filter === 'all') return data.requests;
    return data.requests.filter((leave) => leave.status === filter);
  }, [data, filter]);

  const start = form.startDate;
  const end = form.endDate;
  const validRange = isValidDateStr(start) && isValidDateStr(end) && end >= start;
  const previewDays = validRange ? countWeekdaysForLeave(start, end) : 0;

  function openModal() {
    if (!data) return;
    setForm({ leaveType: data.leaveTypes[0] || 'Annual', startDate: data.today, endDate: data.today, reason: '' });
    setFormError('');
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError('');

    if (!data) return;
    if (!isValidDateStr(form.startDate) || !isValidDateStr(form.endDate)) {
      setFormError('Choose a valid start date and end date.');
      return;
    }
    if (form.startDate < data.today) {
      setFormError('Leave requests must start today or later.');
      return;
    }
    if (form.endDate < form.startDate) {
      setFormError('The end date must be on or after the start date.');
      return;
    }
    if (form.reason.trim().length < 3) {
      setFormError('Add a short reason for your leave request.');
      return;
    }

    setSaving(true);
    try {
      const result = await apiFetch<{ message: string }>('/api/staff/leaves', {
        method: 'POST',
        body: JSON.stringify({
          leaveType: form.leaveType,
          startDate: form.startDate,
          endDate: form.endDate,
          reason: form.reason.trim(),
        }),
      });
      setToast({ type: 'success', message: result.message });
      setModalOpen(false);
      setSaving(false);
      setFilter('all');
      await load(true);
    } catch (err) {
      setFormError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Leave"
        title="Time off, made easy"
        subtitle="Send a request, add a reason, and follow your admin’s decision here."
      >
        <button type="button" className="btn btn-primary" onClick={openModal} disabled={!data}>
          <Plus size={18} /> Request leave
        </button>
      </PageHeader>

      {loading && !data ? (
        <PageLoader label="Loading your leave requests…" />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={() => void load()} />
      ) : data ? (
        <>
          <section className="summary-strip" aria-label="Leave summary">
            <div className="summary-item">
              <span className="summary-icon tone-amber">
                <Clock3 size={20} />
              </span>
              <div>
                <span>Pending</span>
                <strong>{data.counts.pending}</strong>
              </div>
            </div>
            <div className="summary-item">
              <span className="summary-icon tone-green">
                <CheckCircle2 size={20} />
              </span>
              <div>
                <span>Approved</span>
                <strong>{data.counts.approved}</strong>
              </div>
            </div>
            <div className="summary-item">
              <span className="summary-icon tone-red">
                <XCircle size={20} />
              </span>
              <div>
                <span>Rejected</span>
                <strong>{data.counts.rejected}</strong>
              </div>
            </div>
          </section>

          <div className="filter-tabs" role="tablist" aria-label="Filter leave requests">
            {FILTERS.map((item) => {
              const count = item.value === 'all' ? data.requests.length : data.counts[item.value];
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

          {filtered.length === 0 ? (
            <div className="card card-pad">
              <EmptyState
                icon={CalendarPlus}
                title={data.requests.length === 0 ? 'No leave requests yet' : 'Nothing in this list'}
                text={
                  data.requests.length === 0
                    ? 'Planning a day off? Send a request with your dates and a short reason. Your admin will get it right away.'
                    : 'Try another filter to see your other leave requests.'
                }
                tone="blue"
              >
                {data.requests.length === 0 ? (
                  <button type="button" className="btn btn-primary" onClick={openModal}>
                    <Plus size={18} /> Request leave
                  </button>
                ) : null}
              </EmptyState>
            </div>
          ) : (
            <section className="leave-list" aria-label="My leave requests">
              {filtered.map((leave) => (
                <article className="card leave-card" key={leave.id}>
                  <div className="leave-card-head">
                    <div className="leave-person">
                      <span className="leave-type-icon">
                        <CalendarCheck2 size={20} />
                      </span>
                      <div>
                        <h2>{leave.leaveType} leave</h2>
                        <p>
                          Requested {formatDateFromIso(leave.createdAt, data.timezone)} at{' '}
                          {formatTime(leave.createdAt, data.timezone)}
                        </p>
                      </div>
                    </div>
                    <LeaveStatusBadge status={leave.status} />
                  </div>

                  <div className="leave-facts">
                    <span className="leave-dates">
                      <CalendarCheck2 size={16} />
                      {rangeLabel(leave)}
                    </span>
                    <span className="leave-days">
                      {leave.workingDays} working {leave.workingDays === 1 ? 'day' : 'days'}
                    </span>
                  </div>

                  <div className="leave-reason">
                    <span>Your reason</span>
                    <p>{leave.reason}</p>
                  </div>

                  {leave.adminNote ? (
                    <div className="leave-admin-note">
                      <MessageSquareText size={16} />
                      <div>
                        <span>Note from admin</span>
                        <p>{leave.adminNote}</p>
                      </div>
                    </div>
                  ) : null}

                  {leave.status === 'pending' ? (
                    <p className="leave-pending-note">
                      <Clock3 size={15} /> Waiting for your admin to review this request.
                    </p>
                  ) : leave.reviewedAt ? (
                    <p className="leave-reviewed">
                      Reviewed on {formatDateFromIso(leave.reviewedAt, data.timezone)}
                    </p>
                  ) : null}
                </article>
              ))}
            </section>
          )}
        </>
      ) : null}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Request time off"
        subtitle="Your admin will see this request right away."
      >
        <form className="form-stack" onSubmit={onSubmit} noValidate>
          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}

          <div className="field">
            <label htmlFor="leave-type">Leave type</label>
            <select
              id="leave-type"
              value={form.leaveType}
              onChange={(event) => setForm((current) => ({ ...current, leaveType: event.target.value }))}
            >
              {(data?.leaveTypes || ['Annual']).map((type) => (
                <option key={type} value={type}>{type} leave</option>
              ))}
            </select>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="leave-start">Start date</label>
              <input
                id="leave-start"
                type="date"
                min={data?.today}
                value={form.startDate}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    startDate: event.target.value,
                    endDate: current.endDate && current.endDate >= event.target.value ? current.endDate : event.target.value,
                  }))
                }
                required
              />
            </div>
            <div className="field">
              <label htmlFor="leave-end">End date</label>
              <input
                id="leave-end"
                type="date"
                min={form.startDate || data?.today}
                value={form.endDate}
                onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))}
                required
              />
            </div>
          </div>

          <div className="leave-preview">
            {validRange ? (
              <>
                <Badge tone={TYPE_TONES[form.leaveType] || 'neutral'}>{form.leaveType} leave</Badge>
                <span>
                  {previewDays === 0
                    ? 'Weekend only — no working days'
                    : `${previewDays} working ${previewDays === 1 ? 'day' : 'days'} · weekends not counted`}
                </span>
              </>
            ) : (
              <span>Choose a start date and an end date on or after it.</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="leave-reason">Reason</label>
            <textarea
              id="leave-reason"
              rows={3}
              maxLength={500}
              value={form.reason}
              onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
              placeholder="e.g. Family event out of town"
              required
            />
            <small className="field-hint">{form.reason.length}/500 characters</small>
          </div>

          <p className="leave-policy-note">
            Approved leave days are paid and do not reduce your salary. You cannot request dates that overlap a
            pending or approved request.
          </p>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Sending…' : 'Send request'}
            </button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
