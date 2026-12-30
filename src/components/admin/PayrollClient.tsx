'use client';

import {
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Download,
  Info,
  Save,
  SlidersHorizontal,
  UsersRound,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { Toast, type ToastState } from '@/components/Toast';
import {
  Badge,
  EmptyState,
  ErrorPanel,
  PageHeader,
  PageLoader,
} from '@/components/ui';
import { apiFetch, cx, errorMessage } from '@/lib/client';
import { addMonths, formatDateFromIso, formatTime, monthOf } from '@/lib/dates';
import { CURRENCY, money } from '@/lib/format';

type PayrollRow = {
  employeeId: number;
  name: string;
  email: string;
  jobTitle: string;
  active: boolean;
  joinedAt: string;
  monthlySalary: number;
  totalWorkingDays: number;
  expectedDays: number;
  presentDays: number;
  presentWorkdays: number;
  leaveDays: number;
  absentDays: number;
  dailyRate: number;
  absenceDeduction: number;
  overtimeDays: number;
  overtimePay: number;
  bonus: number;
  otherDeduction: number;
  netSalary: number;
  saved: boolean;
  savedAt: string | null;
};

type PayrollData = {
  month: string;
  monthLabel: string;
  today: string;
  timezone: string;
  calculationEnd: string;
  totalWorkingDays: number;
  isCurrentMonth: boolean;
  rows: PayrollRow[];
  summary: {
    employeeCount: number;
    totalBase: number;
    totalNet: number;
    totalAbsenceDeduction: number;
    totalOvertimePay: number;
    totalBonus: number;
    totalOtherDeduction: number;
  };
  savedAt: string | null;
  message?: string;
};

type EditValue = { bonus: string; otherDeduction: string };

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function amountOf(value: string | number | undefined): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function editsFromRows(rows: PayrollRow[]): Record<number, EditValue> {
  const next: Record<number, EditValue> = {};
  for (const row of rows) {
    next[row.employeeId] = {
      bonus: row.bonus ? String(row.bonus) : '',
      otherDeduction: row.otherDeduction ? String(row.otherDeduction) : '',
    };
  }
  return next;
}

function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@]/.test(text) && typeof value === 'string') text = `'${text}`;
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function PayrollClient() {
  const [data, setData] = useState<PayrollData | null>(null);
  const [edits, setEdits] = useState<Record<number, EditValue>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastState>(null);

  const applyData = useCallback((next: PayrollData) => {
    setData(next);
    setEdits(editsFromRows(next.rows));
  }, []);

  const load = useCallback(
    async (month?: string, quiet = false) => {
      if (quiet) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const query = month ? `?month=${encodeURIComponent(month)}` : '';
        const next = await apiFetch<PayrollData>(`/api/admin/payroll${query}`);
        applyData(next);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [applyData]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const live = useMemo(() => {
    if (!data) {
      return { totalNet: 0, totalBonus: 0, totalOtherDeduction: 0, adjustments: 0, dirty: false, invalid: false };
    }
    let invalid = false;
    let dirty = false;
    const totals = data.rows.reduce(
      (acc, row) => {
        const edit = edits[row.employeeId] ?? { bonus: String(row.bonus || ''), otherDeduction: String(row.otherDeduction || '') };
        const rawBonus = edit.bonus.trim() === '' ? 0 : Number(edit.bonus);
        const rawOther = edit.otherDeduction.trim() === '' ? 0 : Number(edit.otherDeduction);
        if (!Number.isFinite(rawBonus) || !Number.isFinite(rawOther) || rawBonus < 0 || rawOther < 0) {
          invalid = true;
        }
        const bonus = Number.isFinite(rawBonus) ? rawBonus : 0;
        const other = Number.isFinite(rawOther) ? rawOther : 0;
        if (round2(bonus) !== round2(row.bonus) || round2(other) !== round2(row.otherDeduction)) dirty = true;
        acc.totalNet += round2(row.monthlySalary + bonus - other - row.absenceDeduction + row.overtimePay);
        acc.totalBonus += bonus;
        acc.totalOtherDeduction += other;
        return acc;
      },
      { totalNet: 0, totalBonus: 0, totalOtherDeduction: 0 }
    );
    return {
      totalNet: round2(totals.totalNet),
      totalBonus: round2(totals.totalBonus),
      totalOtherDeduction: round2(totals.totalOtherDeduction),
      adjustments: round2(totals.totalBonus - totals.totalOtherDeduction),
      dirty,
      invalid,
    };
  }, [data, edits]);

  function updateEdit(employeeId: number, field: keyof EditValue, value: string) {
    setEdits((current) => {
      const row = data?.rows.find((item) => item.employeeId === employeeId);
      const existing = current[employeeId] ?? {
        bonus: row?.bonus ? String(row.bonus) : '',
        otherDeduction: row?.otherDeduction ? String(row.otherDeduction) : '',
      };
      return { ...current, [employeeId]: { ...existing, [field]: value } };
    });
  }

  function rowNet(row: PayrollRow): number {
    const edit = edits[row.employeeId];
    const bonus = amountOf(edit?.bonus.trim() === '' ? 0 : edit?.bonus);
    const other = amountOf(edit?.otherDeduction.trim() === '' ? 0 : edit?.otherDeduction);
    return round2(row.monthlySalary + bonus - other - row.absenceDeduction + row.overtimePay);
  }

  async function saveSheet() {
    if (!data || saving) return;
    if (live.invalid) {
      setToast({ type: 'error', message: 'Bonus and other deduction must be zero or a positive number.' });
      return;
    }
    setSaving(true);
    try {
      const rows = data.rows.map((row) => {
        const edit = edits[row.employeeId];
        return {
          employeeId: row.employeeId,
          bonus: amountOf(edit?.bonus.trim() === '' ? 0 : edit?.bonus),
          otherDeduction: amountOf(edit?.otherDeduction.trim() === '' ? 0 : edit?.otherDeduction),
        };
      });
      const next = await apiFetch<PayrollData>('/api/admin/payroll', {
        method: 'PUT',
        body: JSON.stringify({ month: data.month, rows }),
      });
      applyData(next);
      setToast({ type: 'success', message: next.message || 'Salary sheet saved.' });
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    if (!data || data.rows.length === 0) return;
    const header = [
      'Month',
      'Employee',
      'Email',
      'Job title',
      'Status',
      `Monthly salary (${CURRENCY})`,
      'Working days in month',
      'Working days counted',
      'Present days',
      'Paid leave days',
      'Absent days',
      `Daily rate (${CURRENCY})`,
      `Absence deduction (${CURRENCY})`,
      `Overtime pay (${CURRENCY})`,
      `Bonus (${CURRENCY})`,
      `Other deduction (${CURRENCY})`,
      `Net salary (${CURRENCY})`,
    ];
    const lines = [header.map(csvCell).join(',')];
    for (const row of data.rows) {
      const edit = edits[row.employeeId];
      const bonus = round2(amountOf(edit?.bonus.trim() === '' ? 0 : edit?.bonus));
      const other = round2(amountOf(edit?.otherDeduction.trim() === '' ? 0 : edit?.otherDeduction));
      lines.push(
        [
          data.month,
          row.name,
          row.email,
          row.jobTitle,
          row.active ? 'Active' : 'Paused',
          row.monthlySalary.toFixed(2),
          row.totalWorkingDays,
          row.expectedDays,
          row.presentDays,
          row.leaveDays,
          row.absentDays,
          row.dailyRate.toFixed(2),
          row.absenceDeduction.toFixed(2),
          row.overtimePay.toFixed(2),
          bonus.toFixed(2),
          other.toFixed(2),
          rowNet(row).toFixed(2),
        ]
          .map(csvCell)
          .join(',')
      );
    }
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SimplyHR-Salary-Sheet-${data.month}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setToast({ type: 'success', message: 'Salary sheet downloaded as a CSV file.' });
  }

  const currentMonth = data ? monthOf(data.today) : '';
  const savedLabel = data?.savedAt
    ? `Last saved ${formatDateFromIso(data.savedAt, data.timezone)} at ${formatTime(data.savedAt, data.timezone)}`
    : 'Not saved yet';

  return (
    <>
      <PageHeader
        eyebrow="Payroll"
        title="Salary sheet"
        subtitle="Turn real attendance into a clear monthly salary sheet. Adjust bonus or deductions, then save or export."
      >
        <button
          type="button"
          className="btn btn-soft"
          onClick={exportCsv}
          disabled={!data || data.rows.length === 0 || loading}
        >
          <Download size={17} /> Export CSV
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void saveSheet()}
          disabled={!data || data.rows.length === 0 || loading || saving}
        >
          <Save size={17} /> {saving ? 'Saving…' : 'Save sheet'}
        </button>
      </PageHeader>

      {loading && !data ? (
        <PageLoader label="Preparing the salary sheet…" />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={() => void load()} />
      ) : data ? (
        <>
          <section className="card date-toolbar pay-toolbar" aria-label="Choose a month">
            <div className="date-nav">
              <button
                type="button"
                className="icon-btn icon-btn-bordered"
                onClick={() => void load(addMonths(data.month, -1))}
                aria-label="Previous month"
                disabled={loading || saving}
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
                  aria-label="Salary sheet month"
                  disabled={saving}
                />
              </label>
              <button
                type="button"
                className="icon-btn icon-btn-bordered"
                onClick={() => void load(addMonths(data.month, 1))}
                aria-label="Next month"
                disabled={loading || saving || data.month >= currentMonth}
              >
                <ChevronRight size={19} />
              </button>
              {data.month !== currentMonth ? (
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => void load(currentMonth)}
                  disabled={loading || saving}
                >
                  This month
                </button>
              ) : null}
            </div>
            <div className="date-caption pay-caption">
              <strong>{data.monthLabel}</strong>
              <span>{savedLabel}</span>
              <div className="pay-status-badges">
                {live.dirty ? (
                  <Badge tone="pending" dot>Unsaved changes</Badge>
                ) : data.savedAt ? (
                  <Badge tone="approved" dot>Saved</Badge>
                ) : (
                  <Badge tone="neutral" dot>Live preview</Badge>
                )}
                {refreshing ? <span className="muted-small">Updating…</span> : null}
              </div>
            </div>
          </section>

          {error ? <div className="inline-error">{error}</div> : null}

          <div className="pay-note">
            <Info size={18} />
            <p>
              <strong>How pay is calculated:</strong> monthly salary − (absent working days × daily rate) + bonus −
              other deduction. Daily rate = monthly salary ÷ {data.totalWorkingDays} working days in {data.monthLabel}.
              Approved leave is unpaid unless an admin marks it paid. Overtime uses the company rate from Company settings. Only completed working days are counted, so today never creates a deduction.
            </p>
          </div>

          {data.rows.length === 0 ? (
            <div className="card card-pad">
              <EmptyState
                icon={UsersRound}
                title="No one to pay for this month"
                text="Add team members or choose a different month. Staff appear here after their joining date."
              >
                <Link href="/admin/staff" className="btn btn-primary">Go to staff</Link>
              </EmptyState>
            </div>
          ) : (
            <>
              <section className="stats-grid stats-grid-four" aria-label="Payroll totals">
                <article className="stat-card stat-blue stat-compact">
                  <div className="stat-top">
                    <span className="stat-icon"><WalletCards size={20} /></span>
                    <span className="stat-label">Net payroll</span>
                  </div>
                  <strong className="stat-value stat-money">{money(live.totalNet)}</strong>
                  <p className="stat-foot">For {data.rows.length} {data.rows.length === 1 ? 'person' : 'people'}</p>
                </article>
                <article className="stat-card stat-green stat-compact">
                  <div className="stat-top">
                    <span className="stat-icon"><CircleDollarSign size={20} /></span>
                    <span className="stat-label">Base salary</span>
                  </div>
                  <strong className="stat-value stat-money">{money(data.summary.totalBase)}</strong>
                  <p className="stat-foot">Before adjustments</p>
                </article>
                <article className="stat-card stat-red stat-compact">
                  <div className="stat-top">
                    <span className="stat-icon"><CalendarX2 size={20} /></span>
                    <span className="stat-label">Absence deduction</span>
                  </div>
                  <strong className="stat-value stat-money">−{money(data.summary.totalAbsenceDeduction)}</strong>
                  <p className="stat-foot">Unpaid absent working days</p>
                </article>
                <article className="stat-card stat-amber stat-compact">
                  <div className="stat-top">
                    <span className="stat-icon"><SlidersHorizontal size={20} /></span>
                    <span className="stat-label">Adjustments</span>
                  </div>
                  <strong className="stat-value stat-money">
                    {live.adjustments >= 0 ? '+' : '−'}
                    {money(Math.abs(live.adjustments))}
                  </strong>
                  <p className="stat-foot">Bonus minus other deductions</p>
                </article>
              </section>

              <section className="card table-card pay-table-card" aria-label="Salary sheet table" aria-busy={loading || saving}>
                <div className="table-scroll">
                  <table className="pay-table">
                    <thead>
                      <tr>
                        <th className="pay-sticky-col">Employee</th>
                        <th>Base salary</th>
                        <th className="num">Present</th>
                        <th className="num">Leave</th>
                        <th className="num">Absent</th>
                        <th>Absence deduction</th>
                        <th>Overtime pay</th>
                        <th>Bonus</th>
                        <th>Other deduction</th>
                        <th>Net salary</th>
                      </tr>
                    </thead>
                    <tbody className={cx(loading && 'is-busy')}>
                      {data.rows.map((row) => {
                        const edit = edits[row.employeeId] ?? { bonus: '', otherDeduction: '' };
                        return (
                          <tr key={row.employeeId}>
                            <td className="pay-sticky-col">
                              <div className="pay-person">
                                <Avatar name={row.name} seed={row.employeeId} size="sm" />
                                <div>
                                  <strong>{row.name}</strong>
                                  <span>
                                    {row.jobTitle}
                                    {!row.active ? ' · Paused' : ''}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="money-cell">{money(row.monthlySalary)}</td>
                            <td className="num">
                              <strong>{row.presentDays}</strong>
                              <small>of {row.expectedDays} days</small>
                            </td>
                            <td className="num">
                              <strong>{row.leaveDays}</strong>
                              <small>paid</small>
                            </td>
                            <td className="num">
                              <strong className={row.absentDays > 0 ? 'text-danger' : undefined}>{row.absentDays}</strong>
                              <small>unpaid</small>
                            </td>
                            <td className={row.absenceDeduction > 0 ? 'money-cell text-danger' : 'money-cell'}>
                              −{money(row.absenceDeduction)}
                            </td>
                            <td className="money-cell">
                              {money(row.overtimePay)}
                            </td>
                            <td>
                              <input
                                type="number"
                                className="pay-input"
                                inputMode="decimal"
                                min="0"
                                step="0.01"
                                placeholder="0"
                                value={edit.bonus}
                                onChange={(event) => updateEdit(row.employeeId, 'bonus', event.target.value)}
                                aria-label={`Bonus for ${row.name}`}
                                disabled={saving}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                className="pay-input"
                                inputMode="decimal"
                                min="0"
                                step="0.01"
                                placeholder="0"
                                value={edit.otherDeduction}
                                onChange={(event) => updateEdit(row.employeeId, 'otherDeduction', event.target.value)}
                                aria-label={`Other deduction for ${row.name}`}
                                disabled={saving}
                              />
                            </td>
                            <td className="money-cell pay-net">{money(rowNet(row), true)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="pay-sticky-col">Totals</td>
                        <td className="money-cell">{money(data.summary.totalBase)}</td>
                        <td className="num">{data.rows.reduce((sum, row) => sum + row.presentDays, 0)}</td>
                        <td className="num">{data.rows.reduce((sum, row) => sum + row.leaveDays, 0)}</td>
                        <td className="num">{data.rows.reduce((sum, row) => sum + row.absentDays, 0)}</td>
                        <td className="money-cell">−{money(data.summary.totalAbsenceDeduction)}</td>
                        <td className="money-cell">{money(live.totalBonus)}</td>
                        <td className="money-cell">{money(live.totalOtherDeduction)}</td>
                        <td className="money-cell pay-net">{money(live.totalNet, true)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>

              <section className="pay-mobile" aria-label="Salary sheet cards" aria-busy={loading || saving}>
                {data.rows.map((row) => {
                  const edit = edits[row.employeeId] ?? { bonus: '', otherDeduction: '' };
                  return (
                    <article className={cx('card pay-mobile-card', loading && 'is-busy')} key={row.employeeId}>
                      <div className="pay-mobile-head">
                        <div className="pay-person">
                          <Avatar name={row.name} seed={row.employeeId} />
                          <div>
                            <strong>{row.name}</strong>
                            <span>
                              {row.jobTitle}
                              {!row.active ? ' · Paused' : ''}
                            </span>
                          </div>
                        </div>
                        <div className="pay-mobile-net">
                          <span>Net salary</span>
                          <strong>{money(rowNet(row), true)}</strong>
                        </div>
                      </div>

                      <div className="pay-mobile-facts">
                        <div>
                          <span>Base salary</span>
                          <strong>{money(row.monthlySalary)}</strong>
                        </div>
                        <div>
                          <span>Present</span>
                          <strong>{row.presentDays} of {row.expectedDays} days</strong>
                        </div>
                        <div>
                          <span>Paid leave</span>
                          <strong>{row.leaveDays} {row.leaveDays === 1 ? 'day' : 'days'}</strong>
                        </div>
                        <div>
                          <span>Absent</span>
                          <strong className={row.absentDays > 0 ? 'text-danger' : undefined}>{row.absentDays} {row.absentDays === 1 ? 'day' : 'days'}</strong>
                        </div>
                        <div>
                          <span>Overtime pay</span>
                          <strong>{money(row.overtimePay)}</strong>
                        </div>
                      </div>

                      <div className="pay-mobile-deduction">
                        <span>Absence deduction</span>
                        <strong>−{money(row.absenceDeduction)}</strong>
                      </div>

                      <div className="form-grid pay-mobile-inputs">
                        <div className="field">
                          <label htmlFor={`bonus-${row.employeeId}`}>Bonus</label>
                          <input
                            id={`bonus-${row.employeeId}`}
                            type="number"
                            className="pay-input"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            placeholder="0"
                            value={edit.bonus}
                            onChange={(event) => updateEdit(row.employeeId, 'bonus', event.target.value)}
                            disabled={saving}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor={`other-${row.employeeId}`}>Other deduction</label>
                          <input
                            id={`other-${row.employeeId}`}
                            type="number"
                            className="pay-input"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            placeholder="0"
                            value={edit.otherDeduction}
                            onChange={(event) => updateEdit(row.employeeId, 'otherDeduction', event.target.value)}
                            disabled={saving}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            </>
          )}
        </>
      ) : null}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
