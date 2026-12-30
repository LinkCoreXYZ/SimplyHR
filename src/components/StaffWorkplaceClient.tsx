'use client';

import { CalendarDays, CheckCircle2, Circle, FileCheck2, Laptop, Megaphone, RefreshCw, Star, Target } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorPanel, PageHeader, PageLoader } from '@/components/ui';
import { Toast, type ToastState } from '@/components/Toast';
import { apiFetch, errorMessage } from '@/lib/client';
import { formatDateFromIso, formatDateOnly } from '@/lib/dates';

type Item = { id: number; createdAt: string; updatedAt: string } & Record<string, unknown>;

type WorkplaceData = {
  company: { name: string; logo: string };
  announcements: Item[];
  holidays: Item[];
  onboarding: Item[];
  offboarding: Item[];
  reviews: Item[];
  documents: Item[];
  assets: Item[];
};

export function StaffWorkplaceClient() {
  const [data, setData] = useState<WorkplaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await apiFetch<WorkplaceData>('/api/staff/workplace'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleTask(task: Item) {
    if (busyId !== null) return;
    setBusyId(task.id);
    try {
      const done = !task.done;
      const result = await apiFetch<{ task: Item; message: string }>(`/api/staff/onboarding/${task.id}`, { method: 'PATCH', body: JSON.stringify({ done }) });
      setData((current) => (current ? { ...current, onboarding: current.onboarding.map((item) => (item.id === result.task.id ? result.task : item)) } : current));
      setToast({ type: 'success', message: result.message });
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  if (loading && !data) return <PageLoader label="Loading your workplace…" />;
  if (error && !data) return <ErrorPanel message={error} onRetry={() => { setLoading(true); void load(); }} />;
  if (!data) return null;

  const today = new Date().toISOString().slice(0, 10);
  const holidays = [...data.holidays].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const announcements = [...data.announcements].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.createdAt.localeCompare(a.createdAt));
  const openTasks = data.onboarding.filter((task) => !task.done).length;
  const everythingEmpty = !announcements.length && !holidays.length && !data.onboarding.length && !data.reviews.length && !data.documents.length && !data.assets.length;

  return (
    <div className="page">
      <PageHeader eyebrow="Workplace" title="News, holidays & your records" subtitle="Announcements from your company, upcoming holidays, onboarding tasks, reviews, and assigned assets.">
        <button type="button" className="btn btn-ghost" onClick={() => { void load(); }}><RefreshCw size={16} /> Refresh</button>
      </PageHeader>

      <style>{`
        .wp-section { margin-bottom: 20px; }
        .wp-list { display: grid; gap: 0; }
        .wp-item { padding: 14px 0; border-top: 1px solid var(--line); }
        .wp-item:first-child { border-top: 0; padding-top: 0; }
        .wp-item:last-child { padding-bottom: 0; }
        .wp-item h3 { margin: 0 0 4px; font-size: 14.5px; }
        .wp-meta { color: var(--muted); font-size: 12.5px; line-height: 1.5; }
        .wp-body { margin: 8px 0 0; font-size: 13.5px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
        .wp-task { display: flex; align-items: flex-start; gap: 11px; width: 100%; text-align: left; padding: 12px 0; border: 0; border-top: 1px solid var(--line); background: transparent; color: inherit; cursor: pointer; font: inherit; }
        .wp-task:first-child { border-top: 0; padding-top: 0; }
        .wp-task:last-child { padding-bottom: 0; }
        .wp-task.done strong { text-decoration: line-through; color: var(--muted); }
        .wp-task svg { flex: none; margin-top: 1px; color: var(--blue-dark); }
        .wp-task.done svg { color: var(--green); }
        .wp-task strong { display: block; font-size: 14px; }
        .wp-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: 20px; align-items: start; }
        @media (max-width: 960px) { .wp-grid { grid-template-columns: 1fr; } }
      `}</style>

      {everythingEmpty ? (
        <section className="card card-pad">
          <EmptyState icon={Megaphone} title="Nothing here yet" text="Your admin has not posted announcements, holidays, tasks, or records for you yet. Check back later." />
        </section>
      ) : null}

      {announcements.length ? (
        <section className="card card-pad wp-section">
          <div className="card-head">
            <div><h2>Announcements</h2><p>Updates from {data.company.name}</p></div>
            <span className="summary-icon tone-blue"><Megaphone size={19} /></span>
          </div>
          <div className="wp-list">
            {announcements.map((item) => (
              <article className="wp-item" key={item.id}>
                <h3>
                  {String(item.title || 'Announcement')}{' '}
                  {item.pinned ? <span className="badge badge-pending" style={{ marginLeft: 4 }}>Pinned</span> : null}
                </h3>
                <div className="wp-meta">{String(item.audience || 'Everyone')} · {formatDateFromIso(item.createdAt)}</div>
                <p className="wp-body">{String(item.body || '')}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <div className="wp-grid">
        <section className="card card-pad wp-section">
          <div className="card-head">
            <div><h2>My onboarding tasks</h2><p>{data.onboarding.length ? `${openTasks} open · ${data.onboarding.length - openTasks} done` : 'No tasks assigned yet'}</p></div>
            <span className="summary-icon tone-green"><CheckCircle2 size={19} /></span>
          </div>
          {data.onboarding.length ? (
            <div>
              {data.onboarding.map((task) => (
                <button type="button" key={task.id} className={`wp-task${task.done ? ' done' : ''}`} onClick={() => void toggleTask(task)} disabled={busyId === task.id} aria-pressed={Boolean(task.done)}>
                  {task.done ? <CheckCircle2 size={19} /> : <Circle size={19} />}
                  <span>
                    <strong>{String(task.title || 'Task')}</strong>
                    <span className="wp-meta">
                      {String(task.category || 'General')}
                      {task.dueDate ? ` · Due ${formatDateOnly(String(task.dueDate).slice(0, 10))}` : ''}
                      {task.done ? ' · Complete' : ' · Tap to mark done'}
                    </span>
                    {task.notes ? <span className="wp-body" style={{ display: 'block', marginTop: 3 }}>{String(task.notes)}</span> : null}
                  </span>
                </button>
              ))}
            </div>
          ) : <p className="wp-meta" style={{ margin: 0 }}>Your admin can add onboarding tasks for you. They will show here with a due date.</p>}
        </section>

        <section className="card card-pad wp-section">
          <div className="card-head">
            <div><h2>Holiday calendar</h2><p>Company and public holidays</p></div>
            <span className="summary-icon tone-amber"><CalendarDays size={19} /></span>
          </div>
          {holidays.length ? (
            <div className="wp-list">
              {holidays.map((holiday) => {
                const date = String(holiday.date || '').slice(0, 10);
                return (
                  <div className="wp-item" key={holiday.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <h3>{String(holiday.name || 'Holiday')}</h3>
                      <div className="wp-meta">{date ? formatDateOnly(date, { weekday: true }) : '—'}{holiday.note ? ` · ${String(holiday.note)}` : ''}</div>
                    </div>
                    <span className={`badge ${date && date >= today ? 'badge-approved' : 'badge-neutral'}`}>{String(holiday.type || 'Public')}</span>
                  </div>
                );
              })}
            </div>
          ) : <p className="wp-meta" style={{ margin: 0 }}>No holidays have been added yet.</p>}
        </section>

        {data.reviews.length ? (
          <section className="card card-pad wp-section">
            <div className="card-head">
              <div><h2>My performance reviews</h2><p>Feedback and goals from your manager</p></div>
              <span className="summary-icon tone-blue"><Target size={19} /></span>
            </div>
            <div className="wp-list">
              {data.reviews.map((review) => (
                <article className="wp-item" key={review.id}>
                  <h3>{String(review.cycle || 'Review')} · <Star size={14} style={{ display: 'inline', verticalAlign: '-2px', color: 'var(--amber)' }} /> {String(review.rating ?? '—')} / 5</h3>
                  <div className="wp-meta">
                    {review.reviewDate ? formatDateOnly(String(review.reviewDate).slice(0, 10)) : ''}{review.reviewer ? ` · Reviewed by ${String(review.reviewer)}` : ''}
                  </div>
                  {review.strengths ? <p className="wp-body"><strong>Strengths:</strong> {String(review.strengths)}</p> : null}
                  {review.improvements ? <p className="wp-body"><strong>Areas to improve:</strong> {String(review.improvements)}</p> : null}
                  {review.goals ? <p className="wp-body"><strong>Goals:</strong> {String(review.goals)}</p> : null}
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {(data.documents.length || data.assets.length) ? (
          <section className="card card-pad wp-section">
            <div className="card-head">
              <div><h2>My records</h2><p>Documents on file and assets assigned to you</p></div>
              <span className="summary-icon tone-green"><Laptop size={19} /></span>
            </div>
            <div className="wp-list">
              {data.assets.map((asset) => (
                <div className="wp-item" key={`asset-${asset.id}`}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Laptop size={15} /> {String(asset.name || 'Asset')}</h3>
                  <div className="wp-meta">
                    {String(asset.category || 'Asset')}{asset.assetTag ? ` · Tag ${String(asset.assetTag)}` : ''}{asset.assignedDate ? ` · Assigned ${formatDateOnly(String(asset.assignedDate).slice(0, 10))}` : ''} · {String(asset.status || 'In use')}
                  </div>
                  {asset.notes ? <p className="wp-body">{String(asset.notes)}</p> : null}
                </div>
              ))}
              {data.documents.map((doc) => (
                <div className="wp-item" key={`doc-${doc.id}`}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 7 }}><FileCheck2 size={15} /> {String(doc.title || 'Document')}</h3>
                  <div className="wp-meta">
                    {String(doc.docType || 'Document')}{doc.expiryDate ? ` · Expires ${formatDateOnly(String(doc.expiryDate).slice(0, 10))}` : ' · No expiry date'}
                  </div>
                  {doc.notes ? <p className="wp-body">{String(doc.notes)}</p> : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {data.offboarding.length ? (
        <section className="card card-pad wp-section">
          <div className="card-head">
            <div><h2>Offboarding plan</h2><p>Exit checklist and last working day</p></div>
          </div>
          <div className="wp-list">
            {data.offboarding.map((item) => (
              <div className="wp-item" key={item.id}>
                <h3>Last working day: {item.lastWorkingDay ? formatDateOnly(String(item.lastWorkingDay).slice(0, 10)) : '—'}</h3>
                <div className="wp-meta">
                  {String(item.reason || 'Resignation')} · Handover {item.handoverDone ? 'done' : 'pending'} · Assets {item.assetsReturned ? 'returned' : 'not returned'} · Settlement {item.settlementDone ? 'done' : 'pending'}
                </div>
                {item.notes ? <p className="wp-body">{String(item.notes)}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
