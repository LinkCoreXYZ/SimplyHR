'use client';

import { Building2, LoaderCircle, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState, ErrorPanel, PageHeader, PageLoader } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { Toast, type ToastState } from '@/components/Toast';
import { apiFetch, errorMessage } from '@/lib/client';

type Location = {
  id: number;
  name: string;
  address: string;
  phone: string;
  isDefault: boolean;
  createdAt: string;
};

type LocationsResponse = {
  locations: Location[];
  premiumActive: boolean;
  limit: number | null;
};

export function LocationsClient() {
  const [data, setData] = useState<LocationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await apiFetch<LocationsResponse>('/api/admin/locations'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setName('');
    setAddress('');
    setPhone('');
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(location: Location) {
    setEditing(location);
    setName(location.name);
    setAddress(location.address);
    setPhone(location.phone);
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
    if (name.trim().length < 2) {
      setFormError('Enter a location name.');
      return;
    }
    setSaving(true);
    try {
      const payload = { name, address, phone };
      const result = editing
        ? await apiFetch<{ location: Location; message: string }>(`/api/admin/locations/${editing.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : await apiFetch<{ location: Location; message: string }>('/api/admin/locations', { method: 'POST', body: JSON.stringify(payload) });
      setData((current) => {
        if (!current) return current;
        const locations = editing
          ? current.locations.map((item) => (item.id === result.location.id ? result.location : item))
          : [...current.locations, result.location];
        return { ...current, locations };
      });
      setModalOpen(false);
      setToast({ type: 'success', message: result.message });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove(location: Location) {
    if (busyId !== null) return;
    if (!window.confirm(`Delete ${location.name}? Staff assigned to this office will move to the head office.`)) return;
    setBusyId(location.id);
    try {
      const result = await apiFetch<{ message: string }>(`/api/admin/locations/${location.id}`, { method: 'DELETE' });
      setData((current) => (current ? { ...current, locations: current.locations.filter((item) => item.id !== location.id) } : current));
      setToast({ type: 'success', message: result.message });
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  if (loading && !data) return <PageLoader label="Loading locations…" />;
  if (error && !data) return <ErrorPanel message={error} onRetry={() => { setLoading(true); void load(); }} />;
  if (!data) return null;

  const canAdd = data.premiumActive || data.locations.length < (data.limit ?? Number.MAX_SAFE_INTEGER);

  return (
    <div className="page">
      <PageHeader eyebrow="Company" title="Locations & offices" subtitle="Keep every office, branch, or shop in one place. Staff can be assigned to an office from their profile.">
        {canAdd ? (
          <button type="button" className="btn btn-primary" onClick={openCreate}><Plus size={17} /> Add location</button>
        ) : (
          <Link href="/admin/settings" className="btn btn-primary"><Building2 size={17} /> Request Premium for more offices</Link>
        )}
      </PageHeader>

      <style>{`
        .location-note { display: flex; align-items: flex-start; gap: 12px; padding: 16px 18px; border-radius: 18px; border: 1px solid var(--line); background: var(--card); margin-bottom: 18px; }
        .location-note svg { flex: none; margin-top: 2px; color: var(--blue-dark); }
        .location-note strong { display: block; font-size: 14px; margin-bottom: 2px; }
        .location-note p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.55; }
        .location-note a { color: var(--blue-dark); font-weight: 700; text-decoration: none; }
        .location-card-address { margin: 0; color: var(--muted); font-size: 13.5px; line-height: 1.55; white-space: pre-wrap; }
        .location-card-phone { margin: 6px 0 0; color: var(--muted); font-size: 13px; }
      `}</style>

      <div className="location-note">
        <MapPin size={20} />
        {data.premiumActive ? (
          <div>
            <strong>Premium is active: add as many offices as you need.</strong>
            <p>Each office has its own name, address, and phone number. The head office is your main location and cannot be deleted.</p>
          </div>
        ) : (
          <div>
            <strong>Free plan: one office included</strong>
            <p>
              A business with multiple locations or offices needs the donation pack. Donate BDT 3,500 at{' '}
              <a href="https://www.linkcore.xyz/make-a-donation" target="_blank" rel="noreferrer">linkcore.xyz/make-a-donation</a>, then request Premium in{' '}
              <Link href="/admin/settings">Company settings</Link>. Premium unlocks more offices and unlimited employees for 365 days.
            </p>
          </div>
        )}
      </div>

      {data.locations.length === 0 ? (
        <section className="card card-pad">
          <EmptyState icon={MapPin} title="No locations yet" text="Add your first office to get started.">
            {canAdd ? <button type="button" className="btn btn-primary" onClick={openCreate}><Plus size={17} /> Add location</button> : null}
          </EmptyState>
        </section>
      ) : (
        <section className="staff-grid">
          {data.locations.map((location) => (
            <article className="staff-card" key={location.id}>
              <div className="staff-card-head">
                <div className="staff-card-title">
                  <strong>{location.name}</strong>
                  {location.isDefault ? <span className="badge badge-approved">Head office</span> : null}
                </div>
                <div className="staff-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(location)} aria-label={`Edit ${location.name}`}><Pencil size={15} /></button>
                  {!location.isDefault ? (
                    <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => void remove(location)} disabled={busyId === location.id} aria-label={`Delete ${location.name}`}>
                      {busyId === location.id ? <LoaderCircle size={15} className="spin" /> : <Trash2 size={15} />}
                    </button>
                  ) : null}
                </div>
              </div>
              {location.address ? <p className="location-card-address">{location.address}</p> : <p className="location-card-address">No address added yet.</p>}
              {location.phone ? <p className="location-card-phone">Phone: {location.phone}</p> : null}
            </article>
          ))}
        </section>
      )}

      <Modal open={modalOpen} onClose={closeModal} title={editing ? 'Edit location' : 'Add location'} subtitle="Use the office or branch name your team knows.">
        <form className="form-stack" onSubmit={onSubmit} noValidate>
          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}
          <div className="field">
            <label htmlFor="location-name">Location name</label>
            <input id="location-name" type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Gulshan branch" maxLength={80} autoFocus required />
          </div>
          <div className="field">
            <label htmlFor="location-address">Address (optional)</label>
            <textarea id="location-address" rows={3} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, area, city" maxLength={300} />
          </div>
          <div className="field">
            <label htmlFor="location-phone">Phone (optional)</label>
            <input id="location-phone" type="text" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Office phone number" maxLength={40} />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <LoaderCircle size={16} className="spin" /> : null}
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add location'}
            </button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
