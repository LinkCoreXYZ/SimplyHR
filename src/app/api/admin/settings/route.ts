import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/api-auth';
import {
  DAY_LABELS,
  DONATION_AMOUNT_BDT,
  DONATION_URL,
  FREE_EMPLOYEE_LIMIT,
  PREMIUM_DAYS,
  SUPPORT_EMAIL,
  normalizeWorkDays,
  scheduledHours,
} from '@/lib/company';
import { query } from '@/lib/db';
import { handleError, HttpError, readJson } from '@/lib/http';
import { isValidCurrency, isValidTimezone } from '@/lib/preferences';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function cleanText(value: unknown, label: string, max: number): string {
  const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (text.length < 2) throw new HttpError(`Enter a ${label}.`, 400);
  if (text.length > max) throw new HttpError(`Keep the ${label} under ${max} characters.`, 400);
  return text;
}

export async function GET() {
  try {
    const { context } = await requireAdminContext();
    return NextResponse.json({
      company: context.company,
      premium: context.premium,
      employeeCount: context.employeeCount,
      employeeLimit: context.employeeLimit,
      scheduledHours: scheduledHours(context.company),
      constants: {
        freeLimit: FREE_EMPLOYEE_LIMIT,
        donationAmount: DONATION_AMOUNT_BDT,
        premiumDays: PREMIUM_DAYS,
        donationUrl: DONATION_URL,
        supportEmail: SUPPORT_EMAIL,
        dayLabels: DAY_LABELS,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { session, context } = await requireAdminContext();
    const body = await readJson<Record<string, unknown>>(request);
    const current = context.company;

    const name = body.name !== undefined ? cleanText(body.name, 'company name', 100) : current.name;

    let logo = current.logo;
    if (body.logo !== undefined) {
      if (body.logo === null || body.logo === '') logo = '';
      else {
        const picture = String(body.logo);
        if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(picture)) {
          throw new HttpError('Choose a PNG, JPG, WebP, or GIF logo.', 400);
        }
        if (picture.length > 1_600_000) throw new HttpError('Logo must be smaller than 1.2 MB.', 400);
        logo = picture;
      }
    }

    const workDays = body.workDays !== undefined ? normalizeWorkDays(body.workDays) : current.workDays;
    if (!workDays.length) throw new HttpError('Choose at least one working day.', 400);

    let shiftStart = current.shiftStart;
    let shiftEnd = current.shiftEnd;
    if (body.shiftStart !== undefined) {
      if (typeof body.shiftStart !== 'string' || !TIME_PATTERN.test(body.shiftStart)) throw new HttpError('Choose a valid shift start time.', 400);
      shiftStart = body.shiftStart;
    }
    if (body.shiftEnd !== undefined) {
      if (typeof body.shiftEnd !== 'string' || !TIME_PATTERN.test(body.shiftEnd)) throw new HttpError('Choose a valid shift end time.', 400);
      shiftEnd = body.shiftEnd;
    }
    if (shiftStart === shiftEnd) throw new HttpError('Shift start and end must be different.', 400);

    let breakMinutes = current.breakMinutes;
    if (body.breakMinutes !== undefined) {
      const value = Number(body.breakMinutes);
      if (!Number.isFinite(value) || value < 0 || value > 480) throw new HttpError('Break time must be between 0 and 480 minutes.', 400);
      breakMinutes = Math.round(value);
    }

    let lateGraceMinutes = current.lateGraceMinutes;
    if (body.lateGraceMinutes !== undefined) {
      const value = Number(body.lateGraceMinutes);
      if (!Number.isFinite(value) || value < 0 || value > 240) throw new HttpError('Late grace must be between 0 and 240 minutes.', 400);
      lateGraceMinutes = Math.round(value);
    }

    let overtimeEnabled = current.overtimeEnabled;
    if (body.overtimeEnabled !== undefined) {
      if (typeof body.overtimeEnabled !== 'boolean') throw new HttpError('Choose a valid overtime setting.', 400);
      overtimeEnabled = body.overtimeEnabled;
    }

    let overtimeMultiplier = current.overtimeMultiplier;
    if (body.overtimeMultiplier !== undefined) {
      const value = Number(body.overtimeMultiplier);
      if (!Number.isFinite(value) || value < 1 || value > 5) throw new HttpError('Overtime rate must be between 1× and 5×.', 400);
      overtimeMultiplier = Math.round((value + Number.EPSILON) * 100) / 100;
    }

    let timezone = current.timezone;
    if (body.timezone !== undefined) {
      if (typeof body.timezone !== 'string' || !isValidTimezone(body.timezone)) {
        throw new HttpError('Choose a valid time zone.', 400);
      }
      timezone = body.timezone.trim();
    }

    let currency = current.currency;
    if (body.currency !== undefined) {
      if (typeof body.currency !== 'string' || !isValidCurrency(body.currency)) {
        throw new HttpError('Choose a valid 3-letter currency code.', 400);
      }
      currency = body.currency.trim().toUpperCase();
    }

    if (scheduledHours({ shiftStart, shiftEnd, breakMinutes }) < 0.5) {
      throw new HttpError('The shift must leave at least 30 minutes of work time after breaks.', 400);
    }

    await query(
      `UPDATE companies
       SET name = $2, logo = $3, work_days = $4::int[], shift_start = $5, shift_end = $6,
           break_minutes = $7, late_grace_minutes = $8, overtime_enabled = $9,
           overtime_multiplier = $10, timezone = $11, currency = $12, updated_at = NOW()
       WHERE id = $1`,
      [
        session.companyId,
        name,
        logo,
        workDays,
        shiftStart,
        shiftEnd,
        breakMinutes,
        lateGraceMinutes,
        overtimeEnabled,
        overtimeMultiplier,
        timezone,
        currency,
      ]
    );

    return NextResponse.json({ ok: true, message: 'Company settings were saved.' });
  } catch (error) {
    return handleError(error);
  }
}
