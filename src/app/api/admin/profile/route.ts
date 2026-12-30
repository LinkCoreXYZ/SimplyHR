import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { syncAdminAccount } from '@/lib/admin-accounts';
import { requireAdminApi } from '@/lib/api-auth';
import { normalizeEmail, setSessionCookie, type Session } from '@/lib/auth';
import { query } from '@/lib/db';
import { isValidDateStr } from '@/lib/dates';
import { handleError, HttpError, readJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CHOICES: Record<string, string[]> = {
  education: ["SSC", "HSC", "Bachelor's", "Master's"],
  bloodGroup: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  maritalStatus: ['Single', 'Married', 'Divorced', 'Widowed'],
  gender: ['Male', 'Female', 'Other'],
};

type ProfileRow = {
  email: string;
  name: string;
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
};

function mapProfile(row: ProfileRow | null, email: string, fallbackName: string) {
  return {
    name: row?.name || fallbackName,
    email,
    phone: row?.phone || '',
    profilePicture: row?.profile_picture || '',
    maritalStatus: row?.marital_status || '',
    education: row?.education || '',
    fatherName: row?.father_name || '',
    motherName: row?.mother_name || '',
    presentAddress: row?.present_address || '',
    permanentAddress: row?.permanent_address || '',
    bloodGroup: row?.blood_group || '',
    emergencyContactName: row?.emergency_contact_name || '',
    emergencyContactNumber: row?.emergency_contact_number || '',
    nidNumber: row?.nid_number || '',
    passportNumber: row?.passport_number || '',
    gender: row?.gender || '',
    dateOfBirth: row?.date_of_birth || '',
  };
}

function pickText(body: Record<string, unknown>, key: string, label: string, max: number, fallback: string): string {
  if (body[key] === undefined) return fallback;
  if (body[key] === null) return '';
  const text = String(body[key]).trim().replace(/\s+/g, ' ');
  if (text.length > max) throw new HttpError(`Keep ${label} under ${max} characters.`, 400);
  return text;
}

function pickChoice(body: Record<string, unknown>, key: string, fallback: string): string {
  if (body[key] === undefined) return fallback;
  if (body[key] === null || body[key] === '') return '';
  const value = String(body[key]).trim();
  if (!CHOICES[key].includes(value)) throw new HttpError('Choose a valid option.', 400);
  return value;
}

export async function GET() {
  try {
    const session = await requireAdminApi();
    const email = normalizeEmail(session.email);
    const rows = await query<ProfileRow>(
      `SELECT email, name, phone, profile_picture, marital_status, education, father_name, mother_name,
              present_address, permanent_address, blood_group, emergency_contact_name,
              emergency_contact_number, nid_number, passport_number, gender, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth
       FROM admin_profiles WHERE email = $1 AND company_id = $2`,
      [email, session.companyId]
    );
    return NextResponse.json({ profile: mapProfile(rows[0] || null, email, session.name) });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAdminApi();
    const email = normalizeEmail(session.email);
    const body = await readJson<Record<string, unknown>>(request);

    const rows = await query<ProfileRow>(
      `SELECT email, name, phone, profile_picture, marital_status, education, father_name, mother_name,
              present_address, permanent_address, blood_group, emergency_contact_name,
              emergency_contact_number, nid_number, passport_number, gender, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth
       FROM admin_profiles WHERE email = $1 AND company_id = $2`,
      [email, session.companyId]
    );
    const existing = rows[0] || null;
    const currentName = existing?.name || session.name;

    let name = currentName;
    if (body.name !== undefined) {
      const next = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
      if (next.length < 2) throw new HttpError('Enter your full name.', 400);
      if (next.length > 80) throw new HttpError('Keep your name under 80 characters.', 400);
      name = next;
    }

    const phone = pickText(body, 'phone', 'the phone number', 40, existing?.phone || '');
    let profilePicture = existing?.profile_picture || '';
    if (body.profilePicture !== undefined) {
      if (body.profilePicture === null || body.profilePicture === '') profilePicture = '';
      else {
        const picture = String(body.profilePicture);
        if (!picture.startsWith('data:image/') || !picture.includes(';base64,')) {
          throw new HttpError('Choose a valid profile picture.', 400);
        }
        if (picture.length > 2_000_000) throw new HttpError('Profile picture must be smaller than 1.5 MB.', 400);
        profilePicture = picture;
      }
    }

    const maritalStatus = pickChoice(body, 'maritalStatus', existing?.marital_status || '');
    const education = pickChoice(body, 'education', existing?.education || '');
    const bloodGroup = pickChoice(body, 'bloodGroup', existing?.blood_group || '');
    const gender = pickChoice(body, 'gender', existing?.gender || '');
    const fatherName = pickText(body, 'fatherName', 'the father’s name', 80, existing?.father_name || '');
    const motherName = pickText(body, 'motherName', 'the mother’s name', 80, existing?.mother_name || '');
    const presentAddress = pickText(body, 'presentAddress', 'the present address', 300, existing?.present_address || '');
    const permanentAddress = pickText(body, 'permanentAddress', 'the permanent address', 300, existing?.permanent_address || '');
    const emergencyContactName = pickText(body, 'emergencyContactName', 'the emergency contact name', 80, existing?.emergency_contact_name || '');
    const emergencyContactNumber = pickText(body, 'emergencyContactNumber', 'the emergency contact number', 40, existing?.emergency_contact_number || '');
    const nidNumber = pickText(body, 'nidNumber', 'the government ID number', 40, existing?.nid_number || '');
    const passportNumber = pickText(body, 'passportNumber', 'the passport number', 40, existing?.passport_number || '');

    let dateOfBirth: string | null = existing?.date_of_birth || null;
    if (body.dateOfBirth !== undefined) {
      if (body.dateOfBirth === null || body.dateOfBirth === '') dateOfBirth = null;
      else {
        const value = String(body.dateOfBirth);
        if (!isValidDateStr(value) || value > new Date().toISOString().slice(0, 10) || value < '1900-01-01') {
          throw new HttpError('Choose a valid date of birth.', 400);
        }
        dateOfBirth = value;
      }
    }

    let passwordHash: string | null = null;
    if (body.password !== undefined && body.password !== null && body.password !== '') {
      const password = String(body.password);
      if (password.length < 8) throw new HttpError('Password must have at least 8 characters.', 400);
      if (password.length > 72) throw new HttpError('Password must be 72 characters or fewer.', 400);
      passwordHash = await bcrypt.hash(password, 10);
    }

    await query(
      `INSERT INTO admin_profiles (email, company_id, name, phone, profile_picture, marital_status, education,
         father_name, mother_name, present_address, permanent_address, blood_group, emergency_contact_name,
         emergency_contact_number, nid_number, passport_number, gender, date_of_birth, password_hash, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::date,$19,NOW())
       ON CONFLICT (email) DO UPDATE SET
         company_id = EXCLUDED.company_id, name = EXCLUDED.name, phone = EXCLUDED.phone,
         profile_picture = EXCLUDED.profile_picture, marital_status = EXCLUDED.marital_status,
         education = EXCLUDED.education, father_name = EXCLUDED.father_name, mother_name = EXCLUDED.mother_name,
         present_address = EXCLUDED.present_address, permanent_address = EXCLUDED.permanent_address,
         blood_group = EXCLUDED.blood_group, emergency_contact_name = EXCLUDED.emergency_contact_name,
         emergency_contact_number = EXCLUDED.emergency_contact_number, nid_number = EXCLUDED.nid_number, passport_number = EXCLUDED.passport_number,
         gender = EXCLUDED.gender, date_of_birth = EXCLUDED.date_of_birth,
         password_hash = COALESCE(EXCLUDED.password_hash, admin_profiles.password_hash), updated_at = NOW()`,
      [email, session.companyId, name, phone, profilePicture, maritalStatus, education, fatherName, motherName,
       presentAddress, permanentAddress, bloodGroup, emergencyContactName, emergencyContactNumber, nidNumber,
       passportNumber, gender, dateOfBirth, passwordHash]
    );

    await syncAdminAccount(email, session.companyId, { name, passwordHash });
    if (name !== currentName) {
      const newSession: Session = {
        role: 'admin',
        id: session.id,
        email: session.email,
        name,
        companyId: session.companyId,
        isOwner: session.isOwner,
      };
      await setSessionCookie(newSession);
    }

    return NextResponse.json({ ok: true, profile: mapProfile({ ...(existing || ({} as ProfileRow)), email, name, phone, profile_picture: profilePicture, marital_status: maritalStatus, education, father_name: fatherName, mother_name: motherName, present_address: presentAddress, permanent_address: permanentAddress, blood_group: bloodGroup, emergency_contact_name: emergencyContactName, emergency_contact_number: emergencyContactNumber,     nid_number: nidNumber, passport_number: passportNumber, gender, date_of_birth: dateOfBirth }, email, name), message: 'Your profile was updated.' });
  } catch (error) {
    return handleError(error);
  }
}
