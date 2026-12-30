'use client';

import { Coins, Globe2, LoaderCircle, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Toast, type ToastState } from '@/components/Toast';
import { ErrorPanel, PageLoader } from '@/components/ui';
import { apiFetch, errorMessage } from '@/lib/client';
import type { CompanySettings } from '@/lib/company';
import { setAppTimezone } from '@/lib/dates';
import { setCurrency } from '@/lib/format';
import {
  CURRENCY_OPTIONS,
  FALLBACK_TIMEZONES,
  currencyLabel,
  isValidCurrency,
  isValidTimezone,
  timezoneLabelLong,
} from '@/lib/preferences';

type SettingsResponse = { company: CompanySettings };

function availableTimezones(current: string): string[] {
  let zones: string[] = [];
  try {
    const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone');
    if (Array.isArray(supported) && supported.length) zones = supported;
  } catch {
    zones = [];
  }
  const merged = new Set<string>([...FALLBACK_TIMEZONES, ...zones]);
  if (isValidTimezone(current)) merged.add(current);
  return Array.from(merged).sort((a, b) => timezoneLabelLong(a).localeCompare(timezoneLabelLong(b)));
}

function currencyChoices(current: string) {
  if (CURRENCY_OPTIONS.some((item) => item.code === current)) return CURRENCY_OPTIONS;
  return [{ code: current, label: currencyLabel(current) }, ...CURRENCY_OPTIONS];
}

export function RegionalSettingsClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [timezone, setTimezone] = useState('Asia/Dhaka');
  const [currency, setCurrency] = useState('BDT');
  const [savedTimezone, setSavedTimezone] = useState('Asia/Dhaka');
  const [savedCurrency, setSavedCurrency] = useState('BDT');
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    setError('');
    try {
      const result = await apiFetch<SettingsResponse>('/api/admin/settings');
      const company = result.company;
      setTimezone(company.timezone);
      setCurrency(company.currency);
      setSavedTimezone(company.timezone);
      setSavedCurrency(company.currency);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const zones = useMemo(() => availableTimezones(timezone), [timezone]);
  const currencies = useMemo(() => currencyChoices(currency), [currency]);

  const previewDateTime = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: isValidTimezone(timezone) ? timezone : 'UTC',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZoneName: 'short',
      }).format(now);
    } catch {
      return now.toISOString();
    }
  }, [now, timezone]);

  const previewMoney = useMemo(() => {
    const code = isValidCurrency(currency) ? currency.toUpperCase() : 'USD';
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(45000);
    } catch {
      return `${code} 45,000.00`;
    }
  }, [currency]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!isValidTimezone(timezone)) return setToast({ type: 'error', message: 'Choose a valid time zone.' });
    if (!isValidCurrency(currency)) return setToast({ type: 'error', message: 'Choose a valid currency.' });
    setSaving(true);
    try {
      const result = await apiFetch<{ message: string }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ timezone, currency: currency.toUpperCase() }),
      });
      setCurrency(currency);
      setAppTimezone(timezone);
      setSavedTimezone(timezone);
      setSavedCurrency(currency);
      setToast({ type: 'success', message: 'Time zone and currency were saved. They now apply across your workspace.' });
      router.refresh();
    } catch (err) {
      setToast({ type: 'error', message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageLoader label="Loading time zone and currency…" />;
  if (error) return <div style={{ maxWidth: 980, marginTop: 20 }}><ErrorPanel message={error} onRetry={() => { setLoading(true); void load(); }} /></div>;

  const dirty = timezone !== savedTimezone || currency !== savedCurrency;

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      <style>{`
        .regional-card { max-width: 980px; }
        .regional-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
        .regional-preview { display: flex; flex-wrap: wrap; gap: 10px 22px; margin-top: 16px; padding: 13px 15px; border-radius: 13px; background: var(--blue-soft); color: var(--blue-dark); font-size: 13px; font-weight: 600; }
        .regional-preview strong { color: var(--text); }
        .regional-save { display: flex; justify-content: flex-end; margin-top: 18px; }
        .regional-hint { margin: 8px 0 0; color: var(--muted); font-size: 12.5px; line-height: 1.5; }
        @media (max-width: 640px) { .regional-grid { grid-template-columns: 1fr; } .regional-save .btn { width: 100%; } }
      `}</style>
      <form className="card card-pad regional-card" onSubmit={save}>
        <div className="card-head">
          <div>
            <h2>Time zone & currency</h2>
            <p>Set these once for your business. Dates, attendance, payroll and salary displays use them everywhere.</p>
          </div>
          <span className="stat-icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue-dark)' }}><Globe2 size={20} /></span>
        </div>

        <div className="regional-grid">
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="settings-timezone">Business time zone</label>
            <select id="settings-timezone" value={timezone} onChange={(event) => setTimezone(event.target.value)}>
              {zones.map((zone) => (
                <option key={zone} value={zone}>{timezoneLabelLong(zone)}</option>
              ))}
            </select>
            <p className="regional-hint">Used for today&apos;s date, late marks, attendance closing and payroll month limits.</p>
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="settings-currency">Business currency</label>
            <select id="settings-currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
              {currencies.map((item) => (
                <option key={item.code} value={item.code}>{item.label}</option>
              ))}
            </select>
            <p className="regional-hint">Used for salaries, payroll totals, bonuses, deductions and CSV exports. Changing it does not convert saved salary amounts.</p>
          </div>
        </div>

        <div className="regional-preview" aria-live="polite">
          <span><Globe2 size={14} style={{ verticalAlign: -2, marginRight: 6 }} />Local time: <strong>{previewDateTime}</strong></span>
          <span><Coins size={14} style={{ verticalAlign: -2, marginRight: 6 }} />Salary preview: <strong>{previewMoney}</strong></span>
        </div>

        <div className="regional-save">
          <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
            {saving ? <><LoaderCircle size={17} className="spin" /> Saving…</> : <><Save size={17} /> Save time zone & currency</>}
          </button>
        </div>
      </form>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
