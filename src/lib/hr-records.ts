import { query } from '@/lib/db';
import { isValidDateStr } from '@/lib/dates';
import { HR_MODULES, isHrModule } from '@/lib/hr-modules';
import { HttpError } from '@/lib/http';

export async function validateRecord(
  companyId: number,
  module: string,
  input: unknown
): Promise<Record<string, unknown>> {
  if (!isHrModule(module)) throw new HttpError('That HR module was not found.', 404);
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError('The record data is missing.', 400);
  const source = input as Record<string, unknown>;
  const config = HR_MODULES[module];
  const result: Record<string, unknown> = {};

  for (const field of config.fields) {
    const raw = source[field.key];
    if (field.type === 'checkbox') {
      result[field.key] = raw === true || raw === 'true';
      continue;
    }
    if (raw === undefined || raw === null || raw === '') {
      if (field.required) throw new HttpError(`${field.label} is required.`, 400);
      result[field.key] = field.type === 'number' ? Number(field.defaultValue ?? 0) : '';
      continue;
    }
    if (field.type === 'number') {
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new HttpError(`${field.label} must be a number.`, 400);
      if (field.min !== undefined && value < field.min) throw new HttpError(`${field.label} must be at least ${field.min}.`, 400);
      if (field.max !== undefined && value > field.max) throw new HttpError(`${field.label} must be ${field.max} or less.`, 400);
      result[field.key] = value;
    } else if (field.type === 'date') {
      const value = String(raw);
      if (!isValidDateStr(value)) throw new HttpError(`Choose a valid date for ${field.label.toLowerCase()}.`, 400);
      result[field.key] = value;
    } else if (field.type === 'time') {
      const value = String(raw);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new HttpError(`Choose a valid time for ${field.label.toLowerCase()}.`, 400);
      result[field.key] = value;
    } else if (field.type === 'select') {
      const value = String(raw).trim();
      if (!field.options?.includes(value)) throw new HttpError(`Choose a valid option for ${field.label.toLowerCase()}.`, 400);
      result[field.key] = value;
    } else if (field.type === 'employee') {
      const employeeId = Number(raw);
      if (!Number.isInteger(employeeId) || employeeId <= 0) throw new HttpError(`Choose an employee for ${field.label.toLowerCase()}.`, 400);
      const employees = await query<{ id: number }>('SELECT id FROM employees WHERE id = $1 AND company_id = $2', [employeeId, companyId]);
      if (!employees[0]) throw new HttpError('That employee was not found in this company.', 400);
      result[field.key] = employeeId;
    } else if (field.type === 'url') {
      const value = String(raw).trim();
      if (value.length > 1000) throw new HttpError(`Keep ${field.label.toLowerCase()} under 1000 characters.`, 400);
      let parsed: URL;
      try {
        parsed = new URL(value);
      } catch {
        throw new HttpError(`Enter a full link for ${field.label.toLowerCase()}, starting with https://.`, 400);
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new HttpError(`Enter a web link for ${field.label.toLowerCase()}, starting with https://.`, 400);
      result[field.key] = value;
    } else {
      const value = String(raw).trim();
      const max = field.type === 'textarea' ? 4000 : 300;
      if (value.length > max) throw new HttpError(`Keep ${field.label.toLowerCase()} under ${max} characters.`, 400);
      result[field.key] = value;
    }
  }
  return result;
}

export function mapRecord(row: { id: number; data: Record<string, unknown>; created_at: string | Date; updated_at: string | Date }) {
  return {
    ...row.data,
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}
