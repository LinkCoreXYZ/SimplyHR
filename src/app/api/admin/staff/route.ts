import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/lib/api-auth';
import { assertCanAddEmployee } from '@/lib/company';
import { query } from '@/lib/db';
import { todayInTz } from '@/lib/dates';
import { handleError, HttpError, readJson } from '@/lib/http';
import {
  BLOOD_GROUP_OPTIONS,
  EDUCATION_OPTIONS,
  EMPLOYEE_SELECT,
  EMPLOYMENT_TYPES,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  mapEmployee,
  validateChoice,
  validateDateOfBirth,
  validateJobTitle,
  validateJoinedAt,
  validateLogin,
  validateName,
  validatePassword,
  validateProfilePicture,
  validateSalary,
  validateText,
  type EmployeeDbRow,
} from '@/lib/staff-api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { session, context } = await requireAdminContext();
    const rows = await query<EmployeeDbRow>(`${EMPLOYEE_SELECT} WHERE company_id = $1 ORDER BY active DESC, name ASC`, [session.companyId]);
    const employees = rows.map(mapEmployee);
    return NextResponse.json({
      employees,
      today: todayInTz(context.company.timezone),
      timezone: context.company.timezone,
      currency: context.company.currency,
      summary: {
        total: employees.length,
        active: employees.filter((item) => item.active).length,
        monthlyBase: employees.filter((item) => item.active).reduce((sum, item) => sum + item.monthlySalary, 0),
        limit: context.employeeLimit,
        premiumActive: context.premium.active,
      },
      plan: {
        employeeCount: context.employeeCount,
        employeeLimit: context.employeeLimit,
        premiumActive: context.premium.active,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, context } = await requireAdminContext();
    const companyId = session.companyId;
    const company = context.company;
    const body = await readJson<Record<string, unknown>>(request);

    await assertCanAddEmployee(companyId);

    const today = todayInTz(company.timezone);
    const name = validateName(body.name);
    const email = validateLogin(body.email);
    const password = validatePassword(body.password, true) as string;

    const adminRows = await query<{ id: number }>('SELECT id FROM admins WHERE email = $1', [email]);
    if (adminRows[0]) throw new HttpError('That email belongs to an admin account. Use a different email for staff.', 409);
    const staffRows = await query<{ id: number }>('SELECT id FROM employees WHERE email = $1', [email]);
    if (staffRows[0]) throw new HttpError('A staff member with this email already exists.', 409);

    const passwordHash = await bcrypt.hash(password, 10);
    const values = {
      jobTitle: validateJobTitle(body.jobTitle),
      department: validateText(body.department, 'the department', 80),
      employmentType: validateChoice(body.employmentType, EMPLOYMENT_TYPES, 'Full-time'),
      phone: validateText(body.phone, 'the phone number', 40),
      profilePicture: validateProfilePicture(body.profilePicture),
      maritalStatus: validateChoice(body.maritalStatus, MARITAL_STATUS_OPTIONS),
      education: validateChoice(body.education, EDUCATION_OPTIONS),
      fatherName: validateText(body.fatherName, 'the father’s name', 80),
      motherName: validateText(body.motherName, 'the mother’s name', 80),
      presentAddress: validateText(body.presentAddress, 'the present address', 300),
      permanentAddress: validateText(body.permanentAddress, 'the permanent address', 300),
      bloodGroup: validateChoice(body.bloodGroup, BLOOD_GROUP_OPTIONS),
      emergencyContactName: validateText(body.emergencyContactName, 'the emergency contact name', 80),
      emergencyContactNumber: validateText(body.emergencyContactNumber, 'the emergency contact number', 40),
      nidNumber: validateText(body.nidNumber, 'the government ID number', 40),
      passportNumber: validateText(body.passportNumber, 'the passport number', 40),
      gender: validateChoice(body.gender, GENDER_OPTIONS),
      dateOfBirth: validateDateOfBirth(body.dateOfBirth, company.timezone),
      monthlySalary: validateSalary(body.monthlySalary),
      joinedAt: validateJoinedAt(body.joinedAt, today),
    };

    const inserted = await query<EmployeeDbRow>(
      `INSERT INTO employees (company_id, name, email, password_hash, job_title, department, employment_type, phone,
         profile_picture, marital_status, education, father_name, mother_name, present_address, permanent_address,
         blood_group, emergency_contact_name, emergency_contact_number, nid_number, passport_number, gender, date_of_birth,
         monthly_salary, joined_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22::date,$23,$24::date)
       RETURNING id, company_id, name, email, job_title, department, employment_type, phone, profile_picture,
         marital_status, education, father_name, mother_name, present_address, permanent_address, blood_group,
         emergency_contact_name, emergency_contact_number, nid_number, passport_number, gender,
         to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, monthly_salary::float8 AS monthly_salary,
         to_char(joined_at, 'YYYY-MM-DD') AS joined_at, active, created_at`,
      [companyId, name, email, passwordHash, values.jobTitle, values.department, values.employmentType, values.phone,
       values.profilePicture, values.maritalStatus, values.education, values.fatherName, values.motherName,
       values.presentAddress, values.permanentAddress, values.bloodGroup, values.emergencyContactName,
       values.emergencyContactNumber, values.nidNumber, values.passportNumber, values.gender, values.dateOfBirth, values.monthlySalary,
       values.joinedAt]
    );

    return NextResponse.json(
      { ok: true, employee: mapEmployee(inserted[0]), message: `${name} was added to the team.` },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
