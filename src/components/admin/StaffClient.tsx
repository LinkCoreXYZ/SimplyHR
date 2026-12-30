'use client';

import {
  Camera,
  CalendarDays,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  UserRound,
  UserX,
  UsersRound,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import { Toast, type ToastState } from '@/components/Toast';
import {
  Badge,
  EmptyState,
  ErrorPanel,
  PageHeader,
  PageLoader,
} from '@/components/ui';
import { apiFetch, errorMessage } from '@/lib/client';
import { formatDateOnly } from '@/lib/dates';
import { money } from '@/lib/format';

type Employee = {
  id: number;
  name: string;
  email: string;
  jobTitle: string;
  phone: string;
  profilePicture: string;
  maritalStatus: string;
  education: string;
  fatherName: string;
  motherName: string;
  presentAddress: string;
  permanentAddress: string;
  bloodGroup: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
  nidNumber: string;
  passportNumber: string;
  gender: string;
  dateOfBirth: string;
  monthlySalary: number;
  joinedAt: string;
  active: boolean;
  createdAt: string;
};

type StaffListResponse = {
  employees: Employee[];
  today: string;
  summary: { total: number; active: number; monthlyBase: number };
};

type StaffForm = {
  name: string;
  email: string;
  jobTitle: string;
  phone: string;
  profilePicture: string;
  maritalStatus: string;
  education: string;
  fatherName: string;
  motherName: string;
  presentAddress: string;
  permanentAddress: string;
  bloodGroup: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
  nidNumber: string;
  passportNumber: string;
  gender: string;
  dateOfBirth: string;
  monthlySalary: string;
  joinedAt: string;
  password: string;
};

const EMPTY_FORM: StaffForm = {
  name: '',
  email: '',
  jobTitle: '',
  phone: '',
  profilePicture: '',
  maritalStatus: '',
  education: '',
  fatherName: '',
  motherName: '',
  presentAddress: '',
  permanentAddress: '',
  bloodGroup: '',
  emergencyContactName: '',
  emergencyContactNumber: '',
  nidNumber: '',
  passportNumber: '',
  gender: '',
  dateOfBirth: '',
  monthlySalary: '',
  joinedAt: '',
  password: '',
};

const EDUCATION_OPTIONS = ["SSC", "HSC", "Bachelor's", "Master's"];
const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const MARITAL_STATUS_OPTIONS = ['Single', 'Married', 'Divorced', 'Widowed'];
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

export function StaffClient() {
  const [data, setData] = useState<StaffListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<StaffForm>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function onPictureChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Choose an image file.');
      return;
    }
    if (file.size > 1_500_000) {
      setFormError('Profile picture must be smaller than 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('profilePicture', reader.result);
        setFormError('');
      }
    };
    reader.readAsDataURL(file);
  }

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setError('');
    try {
      const next = await apiFetch<StaffListResponse>('/api/admin/staff');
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
    const term = search.trim().toLowerCase();
    if (!data) return [];
    if (!term) return data.employees;
    return data.employees.filter((employee) =>
      [employee.name, employee.email, employee.jobTitle, employee.phone]
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [data, search]);

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, joinedAt: data?.today || '' });
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(employee: Employee) {
    setEditing(employee);
    setForm({
      name: employee.name,
      email: employee.email,
      jobTitle: employee.jobTitle,
      phone: employee.phone,
      profilePicture: employee.profilePicture,
      maritalStatus: employee.maritalStatus,
      education: employee.education,
      fatherName: employee.fatherName,
      motherName: employee.motherName,
      presentAddress: employee.presentAddress,
      permanentAddress: employee.permanentAddress,
      bloodGroup: employee.bloodGroup,
      emergencyContactName: employee.emergencyContactName,
      emergencyContactNumber: employee.emergencyContactNumber,
      nidNumber: employee.nidNumber,
      passportNumber: employee.passportNumber,
      gender: employee.gender,
      dateOfBirth: employee.dateOfBirth,
      monthlySalary: String(employee.monthlySalary),
      joinedAt: employee.joinedAt,
      password: '',
    });
    setFormError('');
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
  }

  function updateField<K extends keyof StaffForm>(key: K, value: StaffForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Enter the staff member’s full name.');
      return;
    }
    if (!editing) {
      const login = form.email.trim();
      if (login.includes('@')) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(login)) {
          setFormError('Enter a valid email address.');
          return;
        }
      } else if (!/^\+?[0-9]{7,20}$/.test(login.replace(/\s+/g, ''))) {
        setFormError('Enter a valid mobile number or email address.');
        return;
      }
    }
    if (!editing && form.password.length < 8) {
      setFormError('Create a password with at least 8 characters.');
      return;
    }
    if (editing && form.password.length > 0 && form.password.length < 8) {
      setFormError('The new password must have at least 8 characters.');
      return;
    }
    if (form.monthlySalary === '' || Number(form.monthlySalary) < 0) {
      setFormError('Enter a valid monthly salary.');
      return;
    }
    if (!form.joinedAt) {
      setFormError('Choose a joining date.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const payload: Record<string, unknown> = {
          name: form.name,
          jobTitle: form.jobTitle,
          phone: form.phone,
          profilePicture: form.profilePicture,
          maritalStatus: form.maritalStatus,
          education: form.education,
          fatherName: form.fatherName,
          motherName: form.motherName,
          presentAddress: form.presentAddress,
          permanentAddress: form.permanentAddress,
          bloodGroup: form.bloodGroup,
          emergencyContactName: form.emergencyContactName,
          emergencyContactNumber: form.emergencyContactNumber,
          nidNumber: form.nidNumber,
          passportNumber: form.passportNumber,
          gender: form.gender,
          dateOfBirth: form.dateOfBirth,
          monthlySalary: Number(form.monthlySalary),
          joinedAt: form.joinedAt,
        };
        if (form.password) payload.password = form.password;
        const result = await apiFetch<{ message: string }>(`/api/admin/staff/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setToast({ type: 'success', message: result.message });
      } else {
        const result = await apiFetch<{ message: string }>('/api/admin/staff', {
          method: 'POST',
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            password: form.password,
            jobTitle: form.jobTitle,
            phone: form.phone,
            profilePicture: form.profilePicture,
            maritalStatus: form.maritalStatus,
            education: form.education,
            fatherName: form.fatherName,
            motherName: form.motherName,
            presentAddress: form.presentAddress,
            permanentAddress: form.permanentAddress,
            bloodGroup: form.bloodGroup,
            emergencyContactName: form.emergencyContactName,
            emergencyContactNumber: form.emergencyContactNumber,
            nidNumber: form.nidNumber,
            passportNumber: form.passportNumber,
            gender: form.gender,
            dateOfBirth: form.dateOfBirth,
            monthlySalary: Number(form.monthlySalary),
            joinedAt: form.joinedAt,
          }),
        });
        setToast({ type: 'success', message: result.message });
      }
      setModalOpen(false);
      setSaving(false);
      await load(true);
    } catch (err) {
      setFormError(errorMessage(err));
      setSaving(false);
    }
  }

  async function deleteEmployee(employee: Employee) {
    if (busyId !== null) return;
    if (!window.confirm(`Delete ${employee.name} permanently? This cannot be undone.`)) return;
    setBusyId(employee.id);
    try {
      const result = await apiFetch<{ message: string }>(`/api/admin/staff/${employee.id}`, {
        method: 'DELETE',
      });
      setToast({ type: 'success', message: result.message });
      await load(true);
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleActive(employee: Employee) {
    if (busyId !== null) return;
    if (
      employee.active &&
      !window.confirm(
        `Pause ${employee.name}’s account? They will not be able to sign in or clock in until you restore it.`
      )
    ) {
      return;
    }
    setBusyId(employee.id);
    try {
      const result = await apiFetch<{ message: string }>(`/api/admin/staff/${employee.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !employee.active }),
      });
      setToast({ type: 'success', message: result.message });
      await load(true);
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Your team"
        subtitle="Add staff, keep pay details current, and control who can sign in."
      >
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={18} /> Add staff
        </button>
      </PageHeader>

      {loading && !data ? (
        <PageLoader label="Loading your team…" />
      ) : error && !data ? (
        <ErrorPanel message={error} onRetry={() => void load()} />
      ) : data ? (
        <>
          <section className="summary-strip" aria-label="Team summary">
            <div className="summary-item">
              <span className="summary-icon tone-blue">
                <UsersRound size={20} />
              </span>
              <div>
                <span>Total staff</span>
                <strong>{data.summary.total}</strong>
              </div>
            </div>
            <div className="summary-item">
              <span className="summary-icon tone-green">
                <UserCheck size={20} />
              </span>
              <div>
                <span>Active accounts</span>
                <strong>{data.summary.active}</strong>
              </div>
            </div>
            <div className="summary-item">
              <span className="summary-icon tone-red">
                <CalendarDays size={20} />
              </span>
              <div>
                <span>Monthly salary base</span>
                <strong>{money(data.summary.monthlyBase)}</strong>
              </div>
            </div>
          </section>

          <div className="list-toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search by name, role, email, or phone"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search staff"
              />
            </div>
            <span className="list-count">
              {filtered.length} {filtered.length === 1 ? 'person' : 'people'}
            </span>
          </div>

          {data.employees.length === 0 ? (
            <div className="card card-pad">
              <EmptyState
                icon={UserPlus}
                title="Your team starts here"
                text="Add your first staff member. They can sign in and clock in as soon as you save."
              >
                <button type="button" className="btn btn-primary" onClick={openAdd}>
                  <Plus size={18} /> Add your first staff member
                </button>
              </EmptyState>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card card-pad">
              <EmptyState
                icon={UserRound}
                title="No one matches that search"
                text="Try a different name, email, role, or phone number."
                tone="amber"
              />
            </div>
          ) : (
            <section className="staff-grid" aria-label="Staff members">
              {filtered.map((employee) => (
                <article
                  className={`staff-card${employee.active ? '' : ' staff-card-paused'}`}
                  key={employee.id}
                >
                  <div className="staff-card-head">
                    <Avatar name={employee.name} seed={employee.id} src={employee.profilePicture} size="lg" />
                    <div className="staff-card-title">
                      <h2>{employee.name}</h2>
                      <p>{employee.jobTitle}</p>
                    </div>
                    <Badge tone={employee.active ? 'approved' : 'neutral'} dot>
                      {employee.active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>

                  <div className="staff-contact">
                    <span>
                      {employee.email.includes('@') ? <Mail size={15} /> : <Phone size={15} />} {employee.email}
                    </span>
                    <span>
                      <Phone size={15} /> {employee.phone || 'No phone added'}
                    </span>
                  </div>

                  <div className="staff-meta">
                    <div>
                      <span>Monthly salary</span>
                      <strong>{money(employee.monthlySalary)}</strong>
                    </div>
                    <div>
                      <span>Joined</span>
                      <strong>{formatDateOnly(employee.joinedAt, { month: 'short', day: 'numeric', year: true })}</strong>
                    </div>
                  </div>

                  <div className="staff-actions">
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => openEdit(employee)}>
                      <Pencil size={15} /> Edit
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${employee.active ? 'btn-danger-soft' : 'btn-green-soft'}`}
                      onClick={() => void toggleActive(employee)}
                      disabled={busyId === employee.id}
                    >
                      {employee.active ? <UserX size={15} /> : <UserCheck size={15} />}
                      {busyId === employee.id ? 'Saving…' : employee.active ? 'Pause account' : 'Restore account'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={() => void deleteEmployee(employee)}
                      disabled={busyId === employee.id}
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      ) : null}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit staff details' : 'Add a staff member'}
        subtitle={
          editing
            ? 'Update their role, pay, or login password.'
            : 'They will use this login and password to sign in and clock in.'
        }
      >
        <form className="form-stack" onSubmit={onSubmit} noValidate>
          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '8px 0 4px' }}>
            <Avatar name={form.name || 'Staff'} src={form.profilePicture || null} size="lg" />
            <div>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => fileInputRef.current?.click()}>
                <Camera size={15} /> Change photo
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onPictureChange} />
              <p className="field-hint">PNG or JPG, up to 1.5 MB.</p>
            </div>
          </div>

          <div className="field">
            <label htmlFor="staff-name">Full name</label>
            <input
              id="staff-name"
              type="text"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              placeholder="e.g. Ayesha Rahman"
              autoComplete="off"
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label htmlFor="staff-email">Work email or mobile number</label>
            <input
              id="staff-email"
              type="text"
              inputMode="text"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              placeholder="name@company.com or 017xxxxxxxx"
              autoComplete="off"
              disabled={Boolean(editing)}
              required
            />
            {editing ? <small className="field-hint">Login is used to sign in and cannot be changed here.</small> : null}
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="staff-job">Job title</label>
              <input
                id="staff-job"
                type="text"
                value={form.jobTitle}
                onChange={(event) => updateField('jobTitle', event.target.value)}
                placeholder="e.g. Sales associate"
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label htmlFor="staff-phone">Phone</label>
              <input
                id="staff-phone"
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={(event) => updateField('phone', event.target.value)}
                placeholder="Optional"
                autoComplete="off"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="staff-education">Highest level of education</label>
            <select
              id="staff-education"
              value={form.education}
              onChange={(event) => updateField('education', event.target.value)}
            >
              <option value="">Select</option>
              {EDUCATION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="staff-gender">Gender</label>
            <select
              id="staff-gender"
              value={form.gender}
              onChange={(event) => updateField('gender', event.target.value)}
            >
              <option value="">Select</option>
              {GENDER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="staff-dob">Date of birth</label>
              <input
                id="staff-dob"
                type="date"
                value={form.dateOfBirth}
                max={data?.today}
                onChange={(event) => updateField('dateOfBirth', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="staff-blood">Blood group</label>
              <select
                id="staff-blood"
                value={form.bloodGroup}
                onChange={(event) => updateField('bloodGroup', event.target.value)}
              >
                <option value="">Select</option>
                {BLOOD_GROUP_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="staff-marital">Marital status</label>
            <select
              id="staff-marital"
              value={form.maritalStatus}
              onChange={(event) => updateField('maritalStatus', event.target.value)}
            >
              <option value="">Select</option>
              {MARITAL_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="staff-father">Father’s name</label>
              <input
                id="staff-father"
                type="text"
                value={form.fatherName}
                onChange={(event) => updateField('fatherName', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="staff-mother">Mother’s name</label>
              <input
                id="staff-mother"
                type="text"
                value={form.motherName}
                onChange={(event) => updateField('motherName', event.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="staff-present">Present address</label>
            <textarea
              id="staff-present"
              rows={2}
              value={form.presentAddress}
              onChange={(event) => updateField('presentAddress', event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="staff-permanent">Permanent address</label>
            <textarea
              id="staff-permanent"
              rows={2}
              value={form.permanentAddress}
              onChange={(event) => updateField('permanentAddress', event.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="staff-emergency-name">Emergency contact name</label>
              <input
                id="staff-emergency-name"
                type="text"
                value={form.emergencyContactName}
                onChange={(event) => updateField('emergencyContactName', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="staff-emergency-number">Emergency contact number</label>
              <input
                id="staff-emergency-number"
                type="tel"
                value={form.emergencyContactNumber}
                onChange={(event) => updateField('emergencyContactNumber', event.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="staff-gov-id">Government ID number</label>
            <input
              id="staff-gov-id"
              type="text"
              value={form.nidNumber}
              onChange={(event) => updateField('nidNumber', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="staff-passport">Passport number</label>
            <input
              id="staff-passport"
              type="text"
              value={form.passportNumber}
              onChange={(event) => updateField('passportNumber', event.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="staff-salary">Monthly salary</label>
              <input
                id="staff-salary"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={form.monthlySalary}
                onChange={(event) => updateField('monthlySalary', event.target.value)}
                placeholder="0"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="staff-joined">Joining date</label>
              <input
                id="staff-joined"
                type="date"
                value={form.joinedAt}
                max={data?.today}
                onChange={(event) => updateField('joinedAt', event.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="staff-password">{editing ? 'New password' : 'Password'}</label>
            <input
              id="staff-password"
              type="password"
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              placeholder={editing ? 'Leave blank to keep current password' : 'At least 8 characters'}
              autoComplete="new-password"
              required={!editing}
            />
            <small className="field-hint">
              {editing
                ? 'Only fill this in if they forgot their password.'
                : 'Share this email and password with the staff member privately.'}
            </small>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add staff member'}
            </button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
