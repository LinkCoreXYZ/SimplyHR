'use client';

import {
  BadgeCheck,
  Building2,
  Clock3,
  CreditCard,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Toast, type ToastState } from '@/components/Toast';
import { Badge, EmptyState, ErrorPanel, PageHeader, PageLoader } from '@/components/ui';
import { RegionalSettingsClient } from '@/components/RegionalSettingsClient';
import { apiFetch, errorMessage } from '@/lib/client';
import type { CompanySettings, PremiumState } from '@/lib/company';
import { formatDateFromIso } from '@/lib/dates';

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES: Record<number, string> = { 0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday' };

type SettingsData = {
  company: CompanySettings;
  premium: PremiumState;
  employeeCount: number;
  employeeLimit: number | null;
  scheduledHours: number;
  constants: {
    freeLimit: number;
    donationAmount: number;
    premiumDays: number;
    donationUrl: string;
    supportEmail: string;
    dayLabels: Record<string, string> | string[];
  };
};

function shiftHours(start: string, end: string, breakMinutes: number): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let minutes = eh * 60 + em - (sh * 60 + sm);
  if (minutes <= 0) minutes += 24 * 60;
  return Math.round(((minutes - breakMinutes) / 60) * 100) / 100;
}

export function SettingsClient() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const [name, setName] = useState('');
  const [logo, setLogo] = useState('');
  const [workDays, setWorkDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [shiftStart, setShiftStart] = useState('09:00');
  const [shiftEnd, setShiftEnd] = useState('18:00');
  const [breakMinutes, setBreakMinutes] = useState(60);
  const [lateGraceMinutes, setLateGraceMinutes] = useState(10);
  const [overtimeEnabled, setOvertimeEnabled] = useState(true);
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(1.5);
  const [premiumNote, setPremiumNote] = useState('');
  const [logoBusy, setLogoBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const result = await apiFetch<SettingsData>('/api/admin/settings');
      setData(result);
      const c = result.company;
      setName(c.name);
      setLogo(c.logo || '');
      setWorkDays(c.workDays);
      setShiftStart(c.shiftStart);
      setShiftEnd(c.shiftEnd);
      setBreakMinutes(c.breakMinutes);
      setLateGraceMinutes(c.lateGraceMinutes);
      setOvertimeEnabled(c.overtimeEnabled);
      setOvertimeMultiplier(c.overtimeMultiplier);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const hours = useMemo(() => shiftHours(shiftStart, shiftEnd, Number(breakMinutes) || 0), [shiftStart, shiftEnd, breakMinutes]);

  function toggleDay(day: number) {
    setWorkDays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day]));
  }

  async function onLogoPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setToast({ type: 'error', message: 'Choose a PNG, JPG, or WebP image.' });
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setToast({ type: 'error', message: 'Choose an image smaller than 4 MB.' });
      return;
    }
    setLogoBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read that image.'));
        reader.readAsDataURL(file);
      });
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Could not read that image.'));
        img.src = dataUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Your browser could not prepare the image.');
      const scale = Math.min(256 / image.width, 256 / image.height);
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      ctx.clearRect(0, 0, 256, 256);
      ctx.drawImage(image, Math.round((256 - width) / 2), Math.round((256 - height) / 2), width, height);
      let result = canvas.toDataURL('image/webp', 0.9);
      if (!result.startsWith('data:image/webp')) result = canvas.toDataURL('image/png');
      setLogo(result);
      setToast({ type: 'success', message: 'Logo ready. Press “Save company settings” to apply it.' });
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setLogoBusy(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (name.trim().length < 2) return setToast({ type: 'error', message: 'Enter your company name.' });
    if (!workDays.length) return setToast({ type: 'error', message: 'Choose at least one working day.' });
    if (shiftStart === shiftEnd) return setToast({ type: 'error', message: 'Shift start and end must be different.' });
    if (hours < 0.5) return setToast({ type: 'error', message: 'Leave at least 30 minutes of work time after breaks.' });
    setSaving(true);
    try {
      const result = await apiFetch<{ message: string }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          logo,
          workDays: DAY_ORDER.filter((day) => workDays.includes(day)),
          shiftStart,
          shiftEnd,
          breakMinutes: Number(breakMinutes),
          lateGraceMinutes: Number(lateGraceMinutes),
          overtimeEnabled,
          overtimeMultiplier: Number(overtimeMultiplier),
        }),
      });
      setToast({ type: 'success', message: result.message });
      await load();
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function requestPremium() {
    if (requesting) return;
    if (premiumNote.trim().length > 500) return setToast({ type: 'error', message: 'Keep the donation details under 500 characters.' });
    setRequesting(true);
    try {
      const result = await apiFetch<{ message: string }>('/api/admin/settings/premium', {
        method: 'POST',
        body: JSON.stringify({ message: premiumNote }),
      });
      setToast({ type: 'success', message: result.message });
      setPremiumNote('');
      await load();
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setRequesting(false);
    }
  }

  if (loading && !data) return <PageLoader label="Loading company settings…" />;
  if (error && !data) return <ErrorPanel message={error} onRetry={() => { setLoading(true); void load(); }} />;
  if (!data) return null;

  const premium = data.premium;
  const isFree = !premium.active;

  return (
    <div className="page">
      <PageHeader eyebrow="Workspace" title="Company settings" subtitle="Set your brand, working hours, weekends, overtime, and Premium plan.">
        <button type="button" className="btn btn-ghost" onClick={() => void load()}><RefreshCw size={16} /> Refresh</button>
      </PageHeader>

      <form onSubmit={save} className="settings-layout">
        <style>{`
          .settings-layout { display: grid; gap: 20px; max-width: 980px; }
          .logo-row { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
          .logo-preview { width: 86px; height: 86px; border-radius: 20px; border: 1px solid var(--line); background: #fff; display: grid; place-items: center; overflow: hidden; flex: none; }
          .logo-preview img { width: 100%; height: 100%; object-fit: contain; padding: 5px; }
          .logo-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
          .logo-hint { color: var(--muted); font-size: 12.5px; margin: 8px 0 0; line-height: 1.5; }
          .day-picker { display: flex; flex-wrap: wrap; gap: 8px; }
          .day-chip { display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px; border-radius: 999px; border: 1px solid var(--line-strong); background: var(--card); color: var(--text); font-size: 13px; font-weight: 600; cursor: pointer; }
          .day-chip.on { background: var(--blue-soft); border-color: var(--blue); color: var(--blue-dark); }
          .day-chip input { position: absolute; opacity: 0; pointer-events: none; }
          .schedule-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
          .schedule-grid .full { grid-column: 1 / -1; }
          .hours-note { display: flex; align-items: center; gap: 8px; padding: 11px 13px; border-radius: 12px; background: var(--blue-soft); color: var(--blue-dark); font-size: 13px; font-weight: 600; }
          .premium-box { display: flex; flex-direction: column; gap: 14px; }
          .premium-banner { display: flex; align-items: flex-start; gap: 12px; padding: 14px 16px; border-radius: 14px; background: var(--blue-soft); }
          .premium-banner.good { background: var(--green-soft); }
          .premium-banner p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.55; }
          .premium-banner strong { display: block; color: var(--text); margin-bottom: 2px; }
          .premium-steps { margin: 0; padding-left: 20px; color: var(--muted); font-size: 13.5px; line-height: 1.7; }
          .premium-steps strong { color: var(--text); }
          .settings-save { display: flex; justify-content: flex-end; gap: 10px; }
          .settings-save .btn { min-width: 190px; }
          @media (max-width: 640px) { .schedule-grid { grid-template-columns: 1fr; } .settings-save .btn { width: 100%; } }
        `}</style>

        <section className="card card-pad">
          <div className="card-head">
            <div><h2>Brand & logo</h2><p>Your logo appears in the app for your admins and staff.</p></div>
            <Badge tone="neutral">{data.employeeCount} / {premium.active ? '∞' : data.constants.freeLimit} staff</Badge>
          </div>
          <div className="logo-row">
            <div className="logo-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo || '/logo.svg'} alt="Company logo preview" />
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="settings-company-name">Company name</label>
                <input id="settings-company-name" type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="Your company name" required />
              </div>
              <div className="logo-actions" style={{ marginTop: 12 }}>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onLogoPick} />
                <button type="button" className="btn btn-soft btn-sm" onClick={() => fileRef.current?.click()} disabled={logoBusy}>
                  {logoBusy ? <LoaderCircle size={15} className="spin" /> : <ImagePlus size={15} />} Upload logo
                </button>
                {logo ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLogo('')}>
                    <Trash2 size={15} /> Remove logo
                  </button>
                ) : null}
              </div>
              <p className="logo-hint">Square image works best. PNG, JPG, or WebP up to 4 MB. SimplyHR resizes it for fast loading.</p>
            </div>
          </div>
        </section>

        <section className="card card-pad">
          <div className="card-head">
            <div><h2>Work schedule & overtime</h2><p>Attendance and salary calculations use these rules.</p></div>
            <span className="stat-icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-dark)' }}><Clock3 size={20} /></span>
          </div>
          <div style={{ display: 'grid', gap: 18 }}>
            <div>
              <label style={{ display: 'block', fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>Working days</label>
              <div className="day-picker">
                {DAY_ORDER.map((day) => {
                  const on = workDays.includes(day);
                  return (
                    <label key={day} className={`day-chip${on ? ' on' : ''}`}>
                      <input type="checkbox" checked={on} onChange={() => toggleDay(day)} />
                      {DAY_NAMES[day]}
                    </label>
                  );
                })}
              </div>
              <p className="logo-hint">Days you do not choose are weekends. Staff can still clock in on a weekend; that time counts as overtime when overtime is on.</p>
            </div>

            <div className="schedule-grid">
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="settings-start">Shift start</label>
                <input id="settings-start" type="time" value={shiftStart} onChange={(event) => setShiftStart(event.target.value)} required />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="settings-end">Shift end</label>
                <input id="settings-end" type="time" value={shiftEnd} onChange={(event) => setShiftEnd(event.target.value)} required />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="settings-break">Unpaid break (minutes)</label>
                <input id="settings-break" type="number" min={0} max={480} step={5} value={breakMinutes} onChange={(event) => setBreakMinutes(Number(event.target.value))} />
              </div>
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="settings-grace">Late grace (minutes)</label>
                <input id="settings-grace" type="number" min={0} max={240} step={1} value={lateGraceMinutes} onChange={(event) => setLateGraceMinutes(Number(event.target.value))} />
              </div>
              <div className="full hours-note">
                <Clock3 size={16} /> Scheduled work time: {hours} hours per working day
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                <input type="checkbox" checked={overtimeEnabled} onChange={(event) => setOvertimeEnabled(event.target.checked)} style={{ width: 18, height: 18, marginTop: 1 }} />
                <span>
                  <strong style={{ display: 'block', fontSize: 14 }}>Pay overtime</strong>
                  <span style={{ color: 'var(--muted)', fontSize: 13 }}>Extra time after the shift, and work on weekends or holidays, is paid at the overtime rate.</span>
                </span>
              </label>
              {overtimeEnabled ? (
                <div className="schedule-grid" style={{ marginTop: 14 }}>
                  <div className="field" style={{ margin: 0 }}>
                    <label htmlFor="settings-ot">Overtime rate (× normal hourly rate)</label>
                    <input id="settings-ot" type="number" min={1} max={5} step={0.05} value={overtimeMultiplier} onChange={(event) => setOvertimeMultiplier(Number(event.target.value))} />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <div className="settings-save">
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            {saving ? <><LoaderCircle size={18} className="spin" /> Saving…</> : <><Save size={18} /> Save company settings</>}
          </button>
        </div>
      </form>

      <RegionalSettingsClient />

      <section className="card card-pad" style={{ marginTop: 20, maxWidth: 980 }}>
        <div className="card-head">
          <div><h2>Plan & Premium</h2><p>Free for up to {data.constants.freeLimit} employees and one office. Premium unlocks unlimited employees and multiple offices.</p></div>
          <Badge tone={premium.active ? 'approved' : premium.expired ? 'pending' : premium.requestedAt ? 'pending' : 'neutral'} dot>
            {premium.active ? 'Premium active' : premium.expired ? 'Premium expired' : premium.requestedAt ? 'Request pending' : 'Free plan'}
          </Badge>
        </div>
        <div className="premium-box">
          {premium.active ? (
            <div className="premium-banner good">
              <BadgeCheck size={22} style={{ color: 'var(--green)', flex: 'none' }} />
              <p>
                <strong>Premium is active until {premium.until ? formatDateFromIso(premium.until) : '—'} ({premium.daysRemaining} days left).</strong>
                Your team can have unlimited employees and multiple office locations. Thank you for supporting SimplyHR.
              </p>
            </div>
          ) : (
            <>
              <div className="premium-banner">
                <CreditCard size={22} style={{ color: 'var(--blue-dark)', flex: 'none' }} />
                <p>
                  <strong>{premium.expired ? 'Your Premium plan has ended.' : 'Need more than 15 employees or more than one office?'}</strong>
                  Premium is a one-time donation of <strong style={{ display: 'inline' }}>BDT {data.constants.donationAmount.toLocaleString('en-US')}</strong> and stays active for {data.constants.premiumDays} days (one year). Currently {data.employeeCount} of {data.constants.freeLimit} free employee places are used.
                </p>
              </div>
              <ol className="premium-steps">
                <li>Go to <a href={data.constants.donationUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--blue-dark)', fontWeight: 700 }}>linkcore.xyz/make-a-donation</a> and donate BDT {data.constants.donationAmount.toLocaleString('en-US')}.</li>
                <li>Keep your donation receipt or transaction ID.</li>
                <li>Press “I donated — request Premium” below. Add your receipt number so we can find your donation quickly.</li>
                <li>The LinkCore XYZ team checks the donation and enables Premium for {data.constants.premiumDays} days. You will see the new date on this page.</li>
              </ol>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a href={data.constants.donationUrl} target="_blank" rel="noreferrer" className="btn btn-soft">
                  <ExternalLink size={16} /> Make a donation
                </a>
              </div>
              {premium.requestedAt ? (
                <div className="premium-banner">
                  <Clock3 size={21} style={{ color: 'var(--amber-dark)', flex: 'none' }} />
                  <p>
                    <strong>Request sent on {formatDateFromIso(premium.requestedAt)}.</strong>
                    {premium.requestMessage ? ` Your note: “${premium.requestMessage}”.` : ''} The LinkCore XYZ team will enable Premium after checking the donation. For help, email {data.constants.supportEmail}.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="field" style={{ margin: 0 }}>
                    <label htmlFor="premium-note">Donation receipt or transaction ID (optional)</label>
                    <textarea id="premium-note" rows={2} maxLength={500} value={premiumNote} onChange={(event) => setPremiumNote(event.target.value)} placeholder="e.g. bKash TrxID 9F7A2C1B, donated on 30 Dec" />
                  </div>
                  <div>
                    <button type="button" className="btn btn-primary" onClick={() => void requestPremium()} disabled={requesting}>
                      {requesting ? <><LoaderCircle size={17} className="spin" /> Sending request…</> : <><BadgeCheck size={17} /> I donated — request Premium</>}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          <p className="logo-hint" style={{ margin: 0 }}>
            Questions about billing or Premium? Email <a href={`mailto:${data.constants.supportEmail}`} style={{ color: 'var(--blue-dark)', fontWeight: 700 }}>{data.constants.supportEmail}</a>. Premium is linked to this business account and does not renew automatically.
          </p>
        </div>
      </section>

      {!premium.active && isFree && data.employeeCount >= data.constants.freeLimit ? (
        <div style={{ maxWidth: 980, marginTop: 16 }}>
          <EmptyState icon={Building2} title="All 15 free employee places are in use" text="Request Premium above to add more employees. Your current team stays safe on the free plan." tone="amber" />
        </div>
      ) : null}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}