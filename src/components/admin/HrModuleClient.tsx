'use client';

import { LoaderCircle, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { EmptyState, ErrorPanel, PageHeader, PageLoader } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { Toast, type ToastState } from '@/components/Toast';
import { apiFetch, errorMessage } from '@/lib/client';
import { formatDateOnly } from '@/lib/dates';
import { HR_MODULES, type HrField } from '@/lib/hr-modules';

type EmployeeOption = { id: number; name: string; jobTitle: string; active: boolean };
type RecordItem = { id: number; createdAt: string; updatedAt: string } & Record<string, unknown>;
type FormValues = Record<string, string | boolean>;

function initialValues(fields: HrField[], record?: RecordItem): FormValues {
  const values: FormValues = {};
  for (const field of fields) {
    const raw = record ? record[field.key] : field.defaultValue;
    if (field.type === 'checkbox') values[field.key] = Boolean(raw);
    else values[field.key] = raw === undefined || raw === null ? '' : String(raw);
  }
  return values;
}

function displayValue(value: unknown, field: HrField, employeeName: (id: unknown) => string): string {
  if (field.type === 'checkbox') return value ? 'Yes' : 'No';
  if (value === undefined || value === null || value === '') return '—';
  if (field.type === 'employee') return employeeName(value);
  if (field.type === 'date') return formatDateOnly(String(value).slice(0, 10));
  return String(value);
}

function recordTitle(record: RecordItem, fields: HrField[]): string {
  const titleField = fields.find((field) => field.key === 'title' || field.key === 'name') ||
    fields.find((field) => ['text', 'textarea'].includes(field.type) && field.key !== 'employeeId');
  return titleField ? String(record[titleField.key] || 'Untitled') : 'Record';
}

export function HrModuleClient({ moduleKey }: { moduleKey: string }) {
  const config = HR_MODULES[moduleKey];
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecordItem | null>(null);
  const [values, setValues] = useState<FormValues>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setError('');
    try {
      const result = await apiFetch<{ records: RecordItem[]; employees: EmployeeOption[] }>(`/api/admin/hr/${moduleKey}`);
      setRecords(result.records);
      setEmployees(result.employees);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [moduleKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const employeeMap = useMemo(() => new Map(employees.map((item) => [item.id, item.name])), [employees]);
  const employeeName = useCallback((id: unknown) => employeeMap.get(Number(id)) || 'Unknown employee', [employeeMap]);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return records;
    return records.filter((record) => {
      const haystack = [config.searchKeys.map((key) => String(record[key] ?? '')).join(' '), employeeName(record.employeeId)].join(' ').toLowerCase();
      return haystack.includes(text);
    });
  }, [records, query, config.searchKeys, employeeName]);

  function openCreate() {
    setEditing(null);
    setValues(initialValues(config.fields));
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(record: RecordItem) {
    setEditing(record);
    setValues(initialValues(config.fields, record));
    setFormError('');
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
  }

  function setValue(key: string, value: string | boolean) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError('');
    for (const field of config.fields) {
      if (!field.required) continue;
      const value = values[field.key];
      if (field.type !== 'checkbox' && (value === undefined || String(value).trim() === '')) {
        setFormError(`${field.label} is required.`);
        return;
      }
    }
    setSaving(true);
    try {
      const payload = { data: values };
      const result = editing
        ? await apiFetch<{ record: RecordItem; message: string }>(`/api/admin/hr/${moduleKey}/${editing.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : await apiFetch<{ record: RecordItem; message: string }>(`/api/admin/hr/${moduleKey}`, { method: 'POST', body: JSON.stringify(payload) });
      setRecords((current) => (editing ? current.map((item) => (item.id === result.record.id ? result.record : item)) : [result.record, ...current]));
      setModalOpen(false);
      setToast({ type: 'success', message: result.message });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove(record: RecordItem) {
    if (busyId !== null) return;
    if (!window.confirm(`Delete “${recordTitle(record, config.fields)}”? This cannot be undone.`)) return;
    setBusyId(record.id);
    try {
      const result = await apiFetch<{ message: string }>(`/api/admin/hr/${moduleKey}/${record.id}`, { method: 'DELETE' });
      setRecords((current) => current.filter((item) => item.id !== record.id));
      setToast({ type: 'success', message: result.message });
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  const badgeField = config.fields.find((field) => field.key === 'status' || field.key === 'stage' || field.key === 'type');
  const employeeField = config.fields.find((field) => field.type === 'employee');

  return (
    <>
      <PageHeader eyebrow={config.eyebrow} title={config.title} subtitle={config.description}>
        <button type="button" className="btn btn-primary" onClick={openCreate}><Plus size={17} /> Add {config.singular}</button>
      </PageHeader>

      <section className="card card-pad" style={{ marginBottom: 18 }}>
        <div className="list-toolbar" style={{ margin: 0 }}>
          <div className="search-box">
            <Search size={17} />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${config.title.toLowerCase()}`} aria-label={`Search ${config.title}`} />
          </div>
          <span className="list-count">{filtered.length} of {records.length}</span>
        </div>
      </section>

      {loading ? <PageLoader label={`Loading ${config.title.toLowerCase()}…`} /> : null}
      {error && !loading ? <ErrorPanel message={error} onRetry={() => { void load(); }} /> : null}

      {!loading && !error ? (
        filtered.length === 0 ? (
          <section className="card card-pad">
            <EmptyState
              icon={Plus}
              title={records.length ? 'No matching records' : `No ${config.title.toLowerCase()} yet`}
              text={records.length ? 'Try a different search word.' : `Press “Add ${config.singular}” to create the first one.`}
            >
              {!records.length ? <button type="button" className="btn btn-primary" onClick={openCreate}><Plus size={17} /> Add {config.singular}</button> : null}
            </EmptyState>
          </section>
        ) : (
          <section className="staff-grid">
            {filtered.map((record) => (
              <article className="staff-card" key={record.id}>
                <div className="staff-card-head">
                  <div className="staff-card-title">
                    <strong>{recordTitle(record, config.fields)}</strong>
                    {badgeField && record[badgeField.key] ? (
                      <span className={`badge badge-${['Closed', 'Rejected', 'Cancelled', 'Retired'].includes(String(record[badgeField.key])) ? 'rejected' : ['Open', 'Hired', 'Completed', 'Completed'].includes(String(record[badgeField.key])) ? 'approved' : 'pending'}`}>{String(record[badgeField.key])}</span>
                    ) : null}
                  </div>
                  <div className="staff-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(record)} aria-label={`Edit ${recordTitle(record, config.fields)}`}><Pencil size={15} /></button>
                    <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => void remove(record)} disabled={busyId === record.id} aria-label={`Delete ${recordTitle(record, config.fields)}`}>
                      {busyId === record.id ? <LoaderCircle size={15} className="spin" /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </div>
                <dl style={{ margin: 0, display: 'grid', gap: 8 }}>
                  {config.fields
                    .filter((field) => field !== badgeField && !(employeeField && field.key === employeeField.key && !record[field.key]))
                    .map((field) => {
                      const value = displayValue(record[field.key], field, employeeName);
                      if (value === '—' && !field.required) return null;
                      const long = field.type === 'textarea';
                      return (
                        <div key={field.key} style={{ display: long ? 'block' : 'grid', gridTemplateColumns: long ? undefined : 'minmax(0, 130px) minmax(0, 1fr)', gap: long ? 3 : 10 }}>
                          <dt style={{ color: 'var(--muted)', fontSize: 12.5, fontWeight: 600 }}>{field.type === 'employee' && field.key === 'employeeId' ? 'Employee' : field.label}</dt>
                          <dd style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{value}</dd>
                        </div>
                      );
                    })}
                </dl>
              </article>
            ))}
          </section>
        )
      ) : null}

      <Modal open={modalOpen} onClose={closeModal} title={`${editing ? `Edit ${config.singular}` : `Add ${config.singular}`}`} subtitle={config.description}>
        <form className="form-stack" onSubmit={onSubmit} noValidate>
          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}
          <div className="form-grid">
            {config.fields.map((field) => {
              const id = `${moduleKey}-${field.key}`;
              const value = values[field.key];
              const full = field.type === 'textarea' || field.type === 'checkbox';
              if (field.type === 'checkbox') {
                return (
                  <div className="field full" key={field.key} style={{ gridColumn: '1 / -1' }}>
                    <label htmlFor={id} style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', fontWeight: 600 }}>
                      <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => setValue(field.key, event.target.checked)} style={{ width: 18, height: 18 }} />
                      {field.label}
                    </label>
                    {field.hint ? <small className="field-hint">{field.hint}</small> : null}
                  </div>
                );
              }
              return (
                <div className="field" key={field.key} style={full ? { gridColumn: '1 / -1' } : undefined}>
                  <label htmlFor={id}>{field.label}{field.required ? '' : ' (optional)'}</label>
                  {field.type === 'textarea' ? (
                    <textarea id={id} rows={3} value={String(value ?? '')} onChange={(event) => setValue(field.key, event.target.value)} placeholder={field.placeholder} maxLength={4000} required={field.required} />
                  ) : field.type === 'select' ? (
                    <select id={id} value={String(value ?? '')} onChange={(event) => setValue(field.key, event.target.value)} required={field.required}>
                      {!field.required ? <option value="">None</option> : null}
                      {(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  ) : field.type === 'employee' ? (
                    <select id={id} value={String(value ?? '')} onChange={(event) => setValue(field.key, event.target.value)} required={field.required}>
                      <option value="">{field.required ? 'Choose an employee' : 'Not assigned'}</option>
                      {employees.map((employee) => <option key={employee.id} value={String(employee.id)}>{employee.name}{employee.active ? '' : ' (inactive)'}</option>)}
                    </select>
                  ) : (
                    <input
                      id={id}
                      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : 'text'}
                      value={String(value ?? '')}
                      onChange={(event) => setValue(field.key, event.target.value)}
                      placeholder={field.placeholder}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      maxLength={field.type === 'text' ? 300 : undefined}
                      required={field.required}
                    />
                  )}
                  {field.hint ? <small className="field-hint">{field.hint}</small> : null}
                </div>
              );
            })}
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <LoaderCircle size={16} className="spin" /> : null}
              {saving ? 'Saving…' : editing ? 'Save changes' : `Add ${config.singular}`}
            </button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
