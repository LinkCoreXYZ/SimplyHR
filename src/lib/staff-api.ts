import { normalizeLogin, ownerEmail } from '@/lib/auth';
import { APP_TZ, isValidDateStr, todayInTz } from '@/lib/dates';
import { HttpError } from '@/lib/http';

export type EmployeeDbRow = {
  id: number;
  company_id: number;
  name: string;
  email: string;
  job_title: string;
  department: string;
  employment_type: string;
  phone: string;
  profile_picture: string;
  marital_status: string;
  education: string;
  father_name: string;
  mother_name: string;
  present_address: string;
  permanent_address: string;
  blood_group: string;
  emergency_contact_name: string;
  emergency_contact_number: string;
  nid_number: string;
  passport_number: string;
  gender: string;
  date_of_birth: string | null;
  monthly_salary: number;
  joined_at: string;
  active: boolean;
  created_at: string;
};

export const EMPLOYEE_SELECT = `
  SELECT id, company_id, name, email, job_title, department, employment_type, phone, profile_picture,
         marital_status, education, father_name, mother_name, present_address, permanent_address,
         blood_group, emergency_contact_name, emergency_contact_number, nid_number, passport_number, gender,
         to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
         monthly_salary::float8 AS monthly_salary,
         to_char(joined_at, 'YYYY-MM-DD') AS joined_at, active, created_at
  FROM employees
`;

export function mapEmployee(row: EmployeeDbRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    jobTitle: row.job_title,
    department: row.department,
    employmentType: row.employment_type,
    phone: row.phone,
    profilePicture: row.profile_picture || '',
    maritalStatus: row.marital_status || '',
    education: row.education || '',
    fatherName: row.father_name || '',
    motherName: row.mother_name || '',
    presentAddress: row.present_address || '',
    permanentAddress: row.permanent_address || '',
    bloodGroup: row.blood_group || '',
    emergencyContactName: row.emergency_contact_name || '',
    emergencyContactNumber: row.emergency_contact_number || '',
    nidNumber: row.nid_number || '',
    passportNumber: row.passport_number || '',
    gender: row.gender || '',
    dateOfBirth: row.date_of_birth || '',
    monthlySalary: Number(row.monthly_salary),
    joinedAt: row.joined_at,
    active: row.active,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EDUCATION_OPTIONS = ["SSC", "HSC", "Bachelor's", "Master's"];
export const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const MARITAL_STATUS_OPTIONS = ['Single', 'Married', 'Divorced', 'Widowed'];
export const GENDER_OPTIONS = ['Male', 'Female', 'Other'];
export const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Probation'];

export function validateLogin(value: unknown): string {
  const login = normalizeLogin(typeof value === 'string' ? value : '');
  if (login.includes('@')) {
    if (!EMAIL_PATTERN.test(login) || login.length > 254) throw new HttpError('Enter a valid email address or mobile number.', 400);
    if (login === ownerEmail()) throw new HttpError('This email is reserved. Use a different email for staff.', 409);
    return login;
  }
  if (!/^\+?\d{7,20}$/.test(login)) throw new HttpError('Enter a valid email address or mobile number.', 400);
  return login;
}

export function validatePassword(value: unknown, required: boolean): string | null {
  if (value === undefined || value === null || value === '') {
    if (required) throw new HttpError('Create a password with at least 8 characters.', 400);
    return null;
  }
  const password = String(value);
  if (password.length < 8) throw new HttpError('Password must have at least 8 characters.', 400);
  if (password.length > 72) throw new HttpError('Password must be 72 characters or fewer.', 400);
  return password;
}

export function validateName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2) throw new HttpError('Enter the staff member’s full name.', 400);
  if (name.length > 80) throw new HttpError('Keep the name under 80 characters.', 400);
  return name;
}

export function validateText(value: unknown, label: string, maxLength: number, fallback = ''): string {
  if (value === undefined || value === null) return fallback;
  const text = String(value).trim().replace(/\s+/g, ' ');
  if (text.length > maxLength) throw new HttpError(`Keep ${label} under ${maxLength} characters.`, 400);
  return text;
}

export function validateChoice(value: unknown, options: string[], fallback = ''): string {
  if (value === undefined || value === null || value === '') return fallback;
  const choice = String(value).trim();
  if (!options.includes(choice)) throw new HttpError('Choose a valid option.', 400);
  return choice;
}

export function validateSalary(value: unknown): number {
  const salary = Number(value);
  if (!Number.isFinite(salary) || salary < 0) throw new HttpError('Monthly salary must be zero or a positive number.', 400);
  if (salary > 1_000_000_000) throw new HttpError('That monthly salary is too large.', 400);
  return Math.round((salary + Number.EPSILON) * 100) / 100;
}

export function validateJoinedAt(value: unknown, today: string): string {
  if (!isValidDateStr(value)) throw new HttpError('Choose a valid joining date.', 400);
  if (value > today) throw new HttpError('Joining date cannot be in the future.', 400);
  if (value < '1990-01-01') throw new HttpError('Choose a joining date from 1990 or later.', 400);
  return value;
}

export function validateDateOfBirth(value: unknown, timeZone = APP_TZ): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !isValidDateStr(value)) throw new HttpError('Choose a valid date of birth.', 400);
  const today = todayInTz(timeZone);
  if (value > today) throw new HttpError('Date of birth cannot be in the future.', 400);
  if (value < '1900-01-01') throw new HttpError('Choose a date of birth from 1900 or later.', 400);
  return value;
}

export function validateProfilePicture(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const picture = String(value);
  if (!picture.startsWith('data:image/') || !picture.includes(';base64,')) {
    throw new HttpError('Choose a valid profile picture.', 400);
  }
  if (picture.length > 2_000_000) throw new HttpError('Profile picture must be smaller than 1.5 MB.', 400);
  return picture;
}

export function validateJobTitle(value: unknown): string {
  const title = validateText(value, 'the job title', 80, 'Team member');
  return title || 'Team member';
}
