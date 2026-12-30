import { query } from '@/lib/db';
import { HttpError } from '@/lib/http';
import { normalizeCurrency, normalizeTimezone } from '@/lib/preferences';
import { DEFAULT_WORK_DAYS, DAY_LABELS, normalizeWorkDays, scheduledHours } from '@/lib/work';

export const FREE_EMPLOYEE_LIMIT = 15;
export const FREE_LOCATION_LIMIT = 1;
export const DONATION_AMOUNT_BDT = 3500;
export const PREMIUM_DAYS = 365;
export const DONATION_URL = 'https://www.linkcore.xyz/make-a-donation';
export const SUPPORT_EMAIL = 'info@linkcore.xyz';
export { DEFAULT_WORK_DAYS, DAY_LABELS, scheduledHours };

export type CompanyRow = {
  id: number;
  name: string;
  logo: string;
  support_email: string;
  work_days: number[];
  shift_start: string;
  shift_end: string;
  break_minutes: number;
  late_grace_minutes: number;
  overtime_enabled: boolean;
  overtime_multiplier: number;
  timezone: string;
  currency: string;
  premium_until: string | Date | null;
  created_at: string | Date;
};

export type CompanySettings = {
  id: number;
  name: string;
  logo: string;
  supportEmail: string;
  workDays: number[];
  shiftStart: string;
  shiftEnd: string;
  breakMinutes: number;
  lateGraceMinutes: number;
  overtimeEnabled: boolean;
  overtimeMultiplier: number;
  timezone: string;
  currency: string;
  createdAt: string;
};

export type PremiumState = {
  active: boolean;
  expired: boolean;
  until: string | null;
  daysRemaining: number | null;
  requestedAt: string | null;
  requestMessage: string;
  requestedBy: string;
};

export type CompanyContext = {
  company: CompanySettings;
  premium: PremiumState;
  employeeCount: number;
  employeeLimit: number | null;
};

function cleanTime(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const match = value.match(/^(\d{2}):(\d{2})/);
  if (!match) return fallback;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return fallback;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export { normalizeWorkDays };

export function mapCompany(row: CompanyRow): CompanySettings {
  return {
    id: Number(row.id),
    name: row.name,
    logo: row.logo || '',
    supportEmail: row.support_email || SUPPORT_EMAIL,
    workDays: normalizeWorkDays(row.work_days),
    shiftStart: cleanTime(row.shift_start, '09:00'),
    shiftEnd: cleanTime(row.shift_end, '18:00'),
    breakMinutes: Math.max(0, Math.min(480, Number(row.break_minutes) || 0)),
    lateGraceMinutes: Math.max(0, Math.min(240, Number(row.late_grace_minutes) || 0)),
    overtimeEnabled: Boolean(row.overtime_enabled),
    overtimeMultiplier: Math.max(1, Math.min(5, Number(row.overtime_multiplier) || 1.5)),
    timezone: normalizeTimezone(row.timezone),
    currency: normalizeCurrency(row.currency),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export function premiumState(company: CompanyRow, now = Date.now()): PremiumState {
  const enabled = Boolean(company.premium_until);
  const untilDate = enabled ? new Date(company.premium_until as string | Date) : null;
  const expired = Boolean(enabled && (!untilDate || untilDate.getTime() <= now));
  const daysRemaining = untilDate
    ? Math.max(0, Math.ceil((untilDate.getTime() - now) / (24 * 60 * 60 * 1000)))
    : null;
  return {
    active: enabled && !expired,
    expired,
    until: untilDate && !Number.isNaN(untilDate.getTime()) ? untilDate.toISOString() : null,
    daysRemaining,
    requestedAt: null,
    requestMessage: '',
    requestedBy: '',
  };
}

export async function getCompanyRow(companyId: number): Promise<CompanyRow | null> {
  const rows = await query<CompanyRow>('SELECT * FROM companies WHERE id = $1', [companyId]);
  return rows[0] || null;
}

export async function getCompanySettings(companyId: number): Promise<CompanySettings> {
  const row = await getCompanyRow(companyId);
  if (!row) throw new HttpError('That company was not found.', 404);
  return mapCompany(row);
}

export async function getCompanyContext(companyId: number): Promise<CompanyContext> {
  const row = await getCompanyRow(companyId);
  if (!row) throw new HttpError('That company was not found.', 404);
  const premium = premiumState(row);
  const [requestRows, countRows] = await Promise.all([
    query<{ created_at: string; message: string; requested_by: string }>(
      `SELECT created_at, message, requested_by FROM company_requests
       WHERE company_id = $1 AND kind = 'premium' AND status = 'open'
       ORDER BY created_at DESC LIMIT 1`,
      [companyId]
    ),
    query<{ count: number }>('SELECT COUNT(*)::int AS count FROM employees WHERE company_id = $1', [companyId]),
  ]);
  if (requestRows[0]) {
    premium.requestedAt = new Date(requestRows[0].created_at).toISOString();
    premium.requestMessage = requestRows[0].message || '';
    premium.requestedBy = requestRows[0].requested_by || '';
  }
  return {
    company: mapCompany(row),
    premium,
    employeeCount: Number(countRows[0]?.count || 0),
    employeeLimit: premium.active ? null : FREE_EMPLOYEE_LIMIT,
  };
}

export async function assertCanAddLocation(companyId: number): Promise<void> {
  const row = await getCompanyRow(companyId);
  if (!row) throw new HttpError('That company was not found.', 404);
  if (premiumState(row).active) return;
  const rows = await query<{ count: number }>(
    'SELECT COUNT(*)::int AS count FROM locations WHERE company_id = $1',
    [companyId]
  );
  if (Number(rows[0]?.count || 0) >= FREE_LOCATION_LIMIT) {
    throw new HttpError(
      `The free plan includes one office location. To add more offices, donate BDT ${DONATION_AMOUNT_BDT.toLocaleString(
        'en-US'
      )} at linkcore.xyz/make-a-donation, then request Premium in Company settings.`,
      403
    );
  }
}

export async function assertCanAddEmployee(companyId: number): Promise<void> {
  const row = await getCompanyRow(companyId);
  if (!row) throw new HttpError('That company was not found.', 404);
  if (premiumState(row).active) return;
  const rows = await query<{ count: number }>(
    'SELECT COUNT(*)::int AS count FROM employees WHERE company_id = $1',
    [companyId]
  );
  if (Number(rows[0]?.count || 0) >= FREE_EMPLOYEE_LIMIT) {
    throw new HttpError(
      `The free plan includes up to ${FREE_EMPLOYEE_LIMIT} employees. To add more, donate BDT ${DONATION_AMOUNT_BDT.toLocaleString(
        'en-US'
      )} at linkcore.xyz/make-a-donation, then request Premium in Company settings.`,
      403
    );
  }
}
