'use client';

import { BadgeCheck, Building2, Clock3, LogOut, RefreshCw, ShieldCheck, UsersRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Brand } from '@/components/Logo';
import { Toast, type ToastState } from '@/components/Toast';
import { Avatar } from '@/components/Avatar';
import { Badge, EmptyState, ErrorPanel, PageLoader } from '@/components/ui';
import { apiFetch, errorMessage } from '@/lib/client';
import { formatDateFromIso } from '@/lib/dates';

type CompanyItem = {
  id: number;
  name: string;
  logo: string;
  createdAt: string;
  employeeCount: number;
  adminCount: number;
  premium: {
    active: boolean;
    expired: boolean;
    until: string | null;
    daysRemaining: number | null;
    requestedAt: string | null;
    requestMessage: string;
    requestedBy: string;
    requestEmail: string;
  };
};

type OwnerData = {
  stats: { totalCompanies: number; premiumCompanies: number; freeCompanies: number; openRequests: number; totalEmployees: number };
  requests: Array<{ id: number; companyId: number; companyName: string; requestedBy: string; email: string; message: string; createdAt: string }>;
  companies: CompanyItem[];
};

export function OwnerClient() {
  const [data, setData] = useState<OwnerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await apiFetch<OwnerData>('/api/owner/overview'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(company: CompanyItem, action: 'activate' | 'pause') {
    if (busyId !== null) return;
    const promptText = action === 'activate'
      ? `Enable Premium for ${company.name} for 365 days? Check the donation first.`
      : `Move ${company.name} to the free plan (15 employees)? Their data stays safe.`;
    if (!window.confirm(promptText)) return;
    setBusyId(company.id);
    try {
      const result = await apiFetch<{ message: string }>(`/api/owner/companies/${company.id}`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      setToast({ type: 'success', message: result.message });
      await load();
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <div style={{ minHeight: '100dvh', padding: '28px clamp(18px, 4vw, 48px) 64px', maxWidth: 1440, margin: '0 auto' }}>
      <style>{`
        .owner-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 30px; }
        .owner-top .brand-name { color: var(--navy); }
        .owner-company { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 16px 0; border-top: 1px solid var(--line); }
        .owner-company:first-child { border-top: 0; padding-top: 0; }
        .owner-meta { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 5px; color: var(--muted); font-size: 12.5px; }
        .owner-actions { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
        .owner-request { padding: 14px 0; border-top: 1px solid var(--line); }
        .owner-request:first-child { border-top: 0; padding-top: 0; }
        @media (max-width: 720px) { .owner-company { grid-template-columns: auto minmax(0, 1fr); } .owner-actions { grid-column: 1 / -1; justify-content: flex-start; } }
      `}</style>
      <div className="owner-top">
        <Brand subtitle="Platform owner console" />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button type="button" className="btn btn-ghost" onClick={() => void load()}><RefreshCw size={16} /> Refresh</button>
          <button type="button" className="btn btn-ghost" onClick={() => void logout()}><LogOut size={16} /> Sign out</button>
        </div>
      </div>

      <div className="page-head">
        <div className="page-head-copy">
          <p className="eyebrow">SimplyHR platform</p>
          <h1>Businesses and Premium requests</h1>
          <p className="page-sub">Check the donation, then enable Premium for 365 days. Free businesses can keep up to 15 employees.</p>
        </div>
      </div>

      {loading && !data ? <PageLoader label="Loading businesses…" /> : null}
      {error && !data ? <ErrorPanel message={error} onRetry={() => { setLoading(true); void load(); }} /> : null}

      {data ? (
        <>
          <section className="stats-grid stats-grid-four">
            <article className="stat-card stat-blue"><div className="stat-top"><span className="stat-icon"><Building2 size={21} /></span><span className="stat-label">Businesses</span></div><strong className="stat-value">{data.stats.totalCompanies}</strong><p className="stat-foot">{data.stats.totalEmployees} employees in total</p></article>
            <article className="stat-card stat-green"><div className="stat-top"><span className="stat-icon"><BadgeCheck size={21} /></span><span className="stat-label">Premium businesses</span></div><strong className="stat-value">{data.stats.premiumCompanies}</strong><p className="stat-foot">Unlimited employees</p></article>
            <article className="stat-card stat-amber"><div className="stat-top"><span className="stat-icon"><Clock3 size={21} /></span><span className="stat-label">Premium requests</span></div><strong className="stat-value">{data.stats.openRequests}</strong><p className="stat-foot">Waiting for a donation check</p></article>
            <article className="stat-card stat-red"><div className="stat-top"><span className="stat-icon"><UsersRound size={21} /></span><span className="stat-label">Free businesses</span></div><strong className="stat-value">{data.stats.freeCompanies}</strong><p className="stat-foot">Up to 15 employees each</p></article>
          </section>

          <div className="overview-grid">
            <section className="card card-pad">
              <div className="card-head"><div><h2>All businesses</h2><p>Newest first</p></div><Badge tone="neutral">{data.companies.length} total</Badge></div>
              {data.companies.length === 0 ? <EmptyState icon={Building2} title="No businesses yet" text="A business appears here after someone creates an account." /> : (
                <div>
                  {data.companies.map((company) => (
                    <div className="owner-company" key={company.id}>
                      {company.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={company.logo} alt="" width={46} height={46} style={{ objectFit: 'contain', borderRadius: 12, border: '1px solid var(--line)', background: '#fff', padding: 3 }} />
                      ) : <Avatar name={company.name} seed={company.id} />}
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block', fontSize: 15 }}>{company.name}</strong>
                        <div className="owner-meta">
                          <span>{company.employeeCount} employees</span>
                          <span>{company.adminCount} admins</span>
                          <span>Joined {formatDateFromIso(company.createdAt)}</span>
                          {company.premium.active && company.premium.until ? <span>Premium until {formatDateFromIso(company.premium.until)} · {company.premium.daysRemaining} days left</span> : null}
                        </div>
                        {!company.premium.active && company.premium.requestedAt ? (
                          <p style={{ margin: '7px 0 0', color: 'var(--amber)', fontSize: 13 }}>
                            <strong>Requested {formatDateFromIso(company.premium.requestedAt)}</strong> by {company.premium.requestedBy || 'admin'}
                            {company.premium.requestMessage ? ` — “${company.premium.requestMessage}”` : ''}
                          </p>
                        ) : null}
                      </div>
                      <div className="owner-actions">
                        <Badge tone={company.premium.active ? 'approved' : company.premium.expired ? 'pending' : 'neutral'} dot>
                          {company.premium.active ? 'Premium' : company.premium.expired ? 'Expired' : company.premium.requestedAt ? 'Requested' : 'Free'}
                        </Badge>
                        {company.premium.active ? (
                          <button type="button" className="btn btn-ghost btn-sm" disabled={busyId === company.id} onClick={() => void act(company, 'pause')}>Move to free plan</button>
                        ) : (
                          <button type="button" className="btn btn-primary btn-sm" disabled={busyId === company.id} onClick={() => void act(company, 'activate')}><ShieldCheck size={15} /> Enable Premium · 365 days</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="overview-side">
              <section className="card card-pad">
                <div className="card-head"><div><h2>Open donation requests</h2><p>From Company settings → Premium</p></div><Badge tone={data.requests.length ? 'pending' : 'approved'}>{data.requests.length}</Badge></div>
                {data.requests.length === 0 ? <EmptyState icon={BadgeCheck} title="No open requests" text="Requests appear here when a business asks for Premium." tone="green" /> : (
                  <div>
                    {data.requests.map((request) => (
                      <div className="owner-request" key={request.id}>
                        <strong style={{ display: 'block', fontSize: 14 }}>{request.companyName}</strong>
                        <span style={{ display: 'block', color: 'var(--muted)', fontSize: 12.5, marginTop: 3 }}>{request.requestedBy} · {request.email} · {formatDateFromIso(request.createdAt)}</span>
                        {request.message ? <p style={{ margin: '8px 0 0', fontSize: 13.5 }}>{request.message}</p> : null}
                      </div>
                    ))}
                  </div>
                )}
              </section>
              <p className="time-note">Premium lasts 365 days from activation. If Premium is not renewed, the business returns to the free plan. Existing data stays safe, but adding employees stops at 15.</p>
            </div>
          </div>
        </>
      ) : null}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
