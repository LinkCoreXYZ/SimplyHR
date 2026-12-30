import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { requireAdminApi, requireAdminContext } from '@/lib/api-auth';
import { query } from '@/lib/db';
import { todayInTz } from '@/lib/dates';
import { handleError, HttpError, parseId, readJson } from '@/lib/http';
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
  validateName,
  validatePassword,
  validateProfilePicture,
  validateSalary,
  validateText,
  type EmployeeDbRow,
} from '@/lib/staff-api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { session, context: adminContext } = await requireAdminContext();
    const id = parseId((await context.params).id);
    const body = await readJson<Record<string, unknown>>(request);
    const company = adminContext.company;
    const today = todayInTz(company.timezone);

    const existingRows = await query<EmployeeDbRow>(`${EMPLOYEE_SELECT} WHERE id = $1 AND company_id = $2`, [id, session.companyId]);
    const existing = existingRows[0];
    if (!existing) throw new HttpError('That staff member was not found.', 404);

    const name = body.name !== undefined ? validateName(body.name) : existing.name;
    const jobTitle = body.jobTitle !== undefined ? validateJobTitle(body.jobTitle) : existing.job_title;
    const department = body.department !== undefined ? validateText(body.department, 'the department', 80) : existing.department;
    const employmentType = body.employmentType !== undefined
      ? validateChoice(body.employmentType, EMPLOYMENT_TYPES, 'Full-time')
      : existing.employment_type;
    const phone = body.phone !== undefined ? validateText(body.phone, 'the phone number', 40) : existing.phone;
    const profilePicture = body.profilePicture !== undefined ? validateProfilePicture(body.profilePicture) : existing.profile_picture;
    const maritalStatus = body.maritalStatus !== undefined ? validateChoice(body.maritalStatus, MARITAL_STATUS_OPTIONS) : existing.marital_status;
    const education = body.education !== undefined ? validateChoice(body.education, EDUCATION_OPTIONS) : existing.education;
    const fatherName = body.fatherName !== undefined ? validateText(body.fatherName, 'the father’s name', 80) : existing.father_name;
    const motherName = body.motherName !== undefined ? validateText(body.motherName, 'the mother’s name', 80) : existing.mother_name;
    const presentAddress = body.presentAddress !== undefined ? validateText(body.presentAddress, 'the present address', 300) : existing.present_address;
    const permanentAddress = body.permanentAddress !== undefined ? validateText(body.permanentAddress, 'the permanent address', 300) : existing.permanent_address;
    const bloodGroup = body.bloodGroup !== undefined ? validateChoice(body.bloodGroup, BLOOD_GROUP_OPTIONS) : existing.blood_group;
    const emergencyContactName = body.emergencyContactName !== undefined ? validateText(body.emergencyContactName, 'the emergency contact name', 80) : existing.emergency_contact_name;
    const emergencyContactNumber = body.emergencyContactNumber !== undefined ? validateText(body.emergencyContactNumber, 'the emergency contact number', 40) : existing.emergency_contact_number;
    const nidNumber = body.nidNumber !== undefined ? validateText(body.nidNumber, 'the government ID number', 40) : existing.nid_number;
    const passportNumber = body.passportNumber !== undefined ? validateText(body.passportNumber, 'the passport number', 40) : existing.passport_number;
    const gender = body.gender !== undefined ? validateChoice(body.gender, GENDER_OPTIONS) : existing.gender;
    const dateOfBirth = body.dateOfBirth !== undefined ? validateDateOfBirth(body.dateOfBirth, company.timezone) : existing.date_of_birth;
    const monthlySalary = body.monthlySalary !== undefined ? validateSalary(body.monthlySalary) : Number(existing.monthly_salary);
    const joinedAt = body.joinedAt !== undefined ? validateJoinedAt(body.joinedAt, today) : existing.joined_at;
    let active = existing.active;
    if (body.active !== undefined) {
      if (typeof body.active !== 'boolean') throw new HttpError('Invalid account status.', 400);
      active = body.active;
    }
    const password = validatePassword(body.password, false);
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    const updated = await query<EmployeeDbRow>(
      `UPDATE employees
       SET name = $3, job_title = $4, department = $5, employment_type = $6, phone = $7, profile_picture = $8,
           marital_status = $9, education = $10, father_name = $11, mother_name = $12, present_address = $13,
           permanent_address = $14, blood_group = $15, emergency_contact_name = $16, emergency_contact_number = $17,
           nid_number = $18, passport_number = $19, gender = $20, date_of_birth = $21::date, monthly_salary = $22, joined_at = $23::date,
           active = $24, password_hash = COALESCE($25, password_hash), updated_at = NOW()
       WHERE id = $1 AND company_id = $2
       RETURNING id, company_id, name, email, job_title, department, employment_type, phone, profile_picture,
         marital_status, education, father_name, mother_name, present_address, permanent_address, blood_group,
         emergency_contact_name, emergency_contact_number, nid_number, passport_number, gender,
         to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth, monthly_salary::float8 AS monthly_salary,
         to_char(joined_at, 'YYYY-MM-DD') AS joined_at, active, created_at`,
      [id, session.companyId, name, jobTitle, department, employmentType, phone, profilePicture, maritalStatus, education,
       fatherName, motherName, presentAddress, permanentAddress, bloodGroup, emergencyContactName, emergencyContactNumber,
       nidNumber, passportNumber, gender, dateOfBirth, monthlySalary, joinedAt, active, passwordHash]
    );

    return NextResponse.json({ ok: true, employee: mapEmployee(updated[0]), message: `${name}’s details were updated.` });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminApi();
    const id = parseId((await context.params).id);
    const rows = await query<{ name: string }>('DELETE FROM employees WHERE id = $1 AND company_id = $2 RETURNING name', [
      id,
      session.companyId,
    ]);
    if (!rows[0]) throw new HttpError('That staff member was not found.', 404);
    return NextResponse.json({ ok: true, message: `${rows[0].name} was deleted.` });
  } catch (error) {
    return handleError(error);
  }
}
