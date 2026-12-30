'use client';

import {
  Camera,
  LoaderCircle,
  Save,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Avatar } from '@/components/Avatar';
import { Toast, type ToastState } from '@/components/Toast';
import { Badge, ErrorPanel, PageHeader, PageLoader } from '@/components/ui';
import { apiFetch, errorMessage } from '@/lib/client';

type Profile = {
  name: string;
  email: string;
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
};

const EDUCATION_OPTIONS = ["SSC", "HSC", "Bachelor's", "Master's"];
const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const MARITAL_STATUS_OPTIONS = ['Single', 'Married', 'Divorced', 'Widowed'];
const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

type FormState = {
  name: string;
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
  password: string;
};

const EMPTY_FORM: FormState = {
  name: '',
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
  password: '',
};

export function AdminProfileClient() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await apiFetch<{ profile: Profile }>('/api/admin/profile');
      setProfile(next.profile);
      setForm({
        name: next.profile.name,
        phone: next.profile.phone,
        profilePicture: next.profile.profilePicture,
        maritalStatus: next.profile.maritalStatus,
        education: next.profile.education,
        fatherName: next.profile.fatherName,
        motherName: next.profile.motherName,
        presentAddress: next.profile.presentAddress,
        permanentAddress: next.profile.permanentAddress,
        bloodGroup: next.profile.bloodGroup,
        emergencyContactName: next.profile.emergencyContactName,
        emergencyContactNumber: next.profile.emergencyContactNumber,
        nidNumber: next.profile.nidNumber,
        passportNumber: next.profile.passportNumber,
        gender: next.profile.gender,
        dateOfBirth: next.profile.dateOfBirth,
        password: '',
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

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

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Enter your full name.');
      return;
    }
    if (form.password && form.password.length < 8) {
      setFormError('The new password must have at least 8 characters.');
      return;
    }

    setSaving(true);
    try {
      const result = await apiFetch<{ profile: Profile; message: string }>('/api/admin/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: form.name,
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
          password: form.password || undefined,
        }),
      });
      setProfile(result.profile);
      setForm((current) => ({ ...current, password: '' }));
      setToast({ type: 'success', message: result.message });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading && !profile) {
    return <PageLoader label="Loading your profile…" />;
  }
  if (error && !profile) {
    return <ErrorPanel message={error} onRetry={() => void load()} />;
  }
  if (!profile) return null;

  return (
    <>
      <PageHeader
        eyebrow="My profile"
        title="Your details"
        subtitle="Update your name, photo, password, and personal records."
      />

      <form className="card card-pad form-stack" onSubmit={onSubmit} noValidate>
        {formError ? <div className="form-alert" role="alert">{formError}</div> : null}

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '8px 0 4px' }}>
          <Avatar name={form.name || profile.name} src={form.profilePicture || null} size="lg" />
          <div>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera size={15} /> Change photo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={onPictureChange}
            />
            <p className="field-hint">PNG or JPG, up to 1.5 MB.</p>
          </div>
        </div>

        <div className="field">
          <label htmlFor="admin-profile-name">Full name</label>
          <input
            id="admin-profile-name"
            type="text"
            value={form.name}
            onChange={(event) => updateField('name', event.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="admin-profile-email">Login</label>
          <input id="admin-profile-email" type="text" value={profile.email} disabled />
        </div>

        <div className="field">
          <label htmlFor="admin-profile-phone">Phone</label>
          <input
            id="admin-profile-phone"
            type="tel"
            value={form.phone}
            onChange={(event) => updateField('phone', event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="admin-profile-education">Highest level of education</label>
          <select
            id="admin-profile-education"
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
          <label htmlFor="admin-profile-gender">Gender</label>
          <select
            id="admin-profile-gender"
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
            <label htmlFor="admin-profile-dob">Date of birth</label>
            <input
              id="admin-profile-dob"
              type="date"
              value={form.dateOfBirth}
              onChange={(event) => updateField('dateOfBirth', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="admin-profile-blood">Blood group</label>
            <select
              id="admin-profile-blood"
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
          <label htmlFor="admin-profile-marital">Marital status</label>
          <select
            id="admin-profile-marital"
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
            <label htmlFor="admin-profile-father">Father’s name</label>
            <input
              id="admin-profile-father"
              type="text"
              value={form.fatherName}
              onChange={(event) => updateField('fatherName', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="admin-profile-mother">Mother’s name</label>
            <input
              id="admin-profile-mother"
              type="text"
              value={form.motherName}
              onChange={(event) => updateField('motherName', event.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="admin-profile-present">Present address</label>
          <textarea
            id="admin-profile-present"
            rows={3}
            value={form.presentAddress}
            onChange={(event) => updateField('presentAddress', event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="admin-profile-permanent">Permanent address</label>
          <textarea
            id="admin-profile-permanent"
            rows={3}
            value={form.permanentAddress}
            onChange={(event) => updateField('permanentAddress', event.target.value)}
          />
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="admin-profile-emergency-name">Emergency contact name</label>
            <input
              id="admin-profile-emergency-name"
              type="text"
              value={form.emergencyContactName}
              onChange={(event) => updateField('emergencyContactName', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="admin-profile-emergency-number">Emergency contact number</label>
            <input
              id="admin-profile-emergency-number"
              type="tel"
              value={form.emergencyContactNumber}
              onChange={(event) => updateField('emergencyContactNumber', event.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="admin-profile-gov-id">Government ID number</label>
          <input
            id="admin-profile-gov-id"
            type="text"
            value={form.nidNumber}
            onChange={(event) => updateField('nidNumber', event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="admin-profile-passport">Passport number</label>
          <input
            id="admin-profile-passport"
            type="text"
            value={form.passportNumber}
            onChange={(event) => updateField('passportNumber', event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="admin-profile-password">New password</label>
          <input
            id="admin-profile-password"
            type="password"
            value={form.password}
            onChange={(event) => updateField('password', event.target.value)}
            placeholder="Leave blank to keep current password"
          />
        </div>

        <div className="modal-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />}
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
