'use client';

import { LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import { Toast, type ToastState } from '@/components/Toast';
import { Badge, ErrorPanel, PageHeader, PageLoader } from '@/components/ui';
import { apiFetch, errorMessage } from '@/lib/client';

type AdminItem = {
  id: number | null;
  name: string;
  email: string;
  primary: boolean;
  image: string | null;
  createdAt: string | null;
  you: boolean;
};

export function AdminsClient() {
  const [admins, setAdmins] = useState<AdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setError('');
    try {
      const next = await apiFetch<{ admins: AdminItem[] }>('/api/admin/admins');
      setAdmins(next.admins);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openAdd() {
    setName('');
    setEmail('');
    setPassword('');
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
      setFormError('Enter the admin’s full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setFormError('Create a password with at least 8 characters.');
      return;
    }

    setSaving(true);
    try {
      const result = await apiFetch<{ message: string }>('/api/admin/admins', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
      setModalOpen(false);
      setToast({ type: 'success', message: result.message });
      await load(true);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function removeAdmin(admin: AdminItem) {
    if (admin.id === null || busyId !== null) return;
    if (!window.confirm(`Remove ${admin.name}’s admin access? They will no longer be able to sign in as an admin.`)) {
      return;
    }
    setBusyId(admin.id);
    try {
      const result = await apiFetch<{ message: string }>(`/api/admin/admins/${admin.id}`, {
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

  return (
    <>
      <PageHeader
        eyebrow="Access"
        title="Admins"
        subtitle="Add other admins or remove them. The primary admin is set in the server settings."
      >
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={18} /> Add admin
        </button>
      </PageHeader>

      {loading && admins.length === 0 ? (
        <PageLoader label="Loading admins…" />
      ) : error && admins.length === 0 ? (
        <ErrorPanel message={error} onRetry={() => void load()} />
      ) : (
        <section className="staff-grid" aria-label="Admins">
          {admins.map((admin) => (
            <article className="staff-card" key={admin.id ?? admin.email}>
              <div className="staff-card-head">
                <Avatar name={admin.name} seed={admin.id ?? admin.email} src={admin.image} size="lg" />
                <div className="staff-card-title">
                  <h2>{admin.name}</h2>
                  <p>{admin.email}</p>
                </div>
                <Badge tone={admin.primary ? 'approved' : 'neutral'} dot>
                  {admin.primary ? 'Primary' : admin.you ? 'You' : 'Admin'}
                </Badge>
              </div>

              <div className="staff-actions">
                {admin.primary ? (
                  <span className="field-hint">
                    Set in the server settings. Name and password can be changed from the Profile page.
                  </span>
                ) : admin.you ? (
                  <span className="field-hint">
                    This is your account. Change your name and password from the Profile page.
                  </span>
                ) : admin.id !== null ? (
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    onClick={() => void removeAdmin(admin)}
                    disabled={busyId === admin.id}
                  >
                    <Trash2 size={15} /> {busyId === admin.id ? 'Removing…' : 'Remove admin'}
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Add an admin"
        subtitle="They can sign in with this email and password. Share the password privately."
      >
        <form className="form-stack" onSubmit={onSubmit} noValidate>
          {formError ? <div className="form-alert" role="alert">{formError}</div> : null}

          <div className="field">
            <label htmlFor="admin-name">Full name</label>
            <input
              id="admin-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Tasmon Islam"
              autoComplete="off"
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@company.com"
              autoComplete="off"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
            <small className="field-hint">
              At least 8 characters. They can change it later from their Profile page.
            </small>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />}
              {saving ? 'Adding…' : 'Add admin'}
            </button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
