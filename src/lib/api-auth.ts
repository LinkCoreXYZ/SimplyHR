import { getSession, type Session } from '@/lib/auth';
import { isActiveAdminAccount } from '@/lib/admin-accounts';
import { getCompanyContext, getCompanySettings, type CompanyContext, type CompanySettings } from '@/lib/company';
import { query } from '@/lib/db';
import { HttpError } from '@/lib/http';

export type StaffProfile = {
  id: number;
  companyId: number;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  employmentType: string;
  phone: string;
  monthlySalary: number;
  joinedAt: string;
  active: boolean;
};

export async function requireOwnerApi(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new HttpError('Please sign in to continue.', 401);
  if (session.role !== 'owner') throw new HttpError('You do not have access to this page.', 403);
  return session;
}

export async function requireAdminApi(): Promise<Session & { companyId: number }> {
  const session = await getSession();
  if (!session) throw new HttpError('Please sign in to continue.', 401);
  if (session.role !== 'admin' || !session.companyId) {
    throw new HttpError('You do not have access to this page.', 403);
  }
  const active = await isActiveAdminAccount(session.email, session.companyId);
  if (!active) {
    throw new HttpError('Your admin access is no longer active. Please sign in again.', 401);
  }
  return { ...session, companyId: session.companyId };
}

export async function requireAdminContext(): Promise<{
  session: Session & { companyId: number };
  context: CompanyContext;
}> {
  const session = await requireAdminApi();
  const context = await getCompanyContext(session.companyId);
  return { session, context };
}

export async function requireActiveStaffApi(): Promise<{
  session: Session & { companyId: number };
  employee: StaffProfile;
  company: CompanySettings;
  context: CompanyContext;
}> {
  const session = await getSession();
  if (!session) throw new HttpError('Please sign in to continue.', 401);
  if (session.role !== 'staff' || !session.id || !session.companyId) {
    throw new HttpError('You do not have access to this page.', 403);
  }
  const rows = await query<{
    id: number;
    company_id: number;
    name: string;
    email: string;
    job_title: string;
    department: string;
    employment_type: string;
    phone: string;
    monthly_salary: number;
    joined_at: string;
    active: boolean;
  }>(
    `SELECT id, company_id, name, email, job_title, department, employment_type, phone,
            monthly_salary::float8 AS monthly_salary,
            to_char(joined_at, 'YYYY-MM-DD') AS joined_at, active
     FROM employees WHERE id = $1 AND company_id = $2`,
    [session.id, session.companyId]
  );
  const employee = rows[0];
  if (!employee) throw new HttpError('Your account was not found. Please ask your admin for help.', 401);
  if (!employee.active) {
    throw new HttpError('Your account is paused. Please contact your admin.', 403);
  }
  const context = await getCompanyContext(session.companyId);
  return {
    session: { ...session, companyId: session.companyId },
    company: context.company,
    context,
    employee: {
      id: employee.id,
      companyId: employee.company_id,
      name: employee.name,
      email: employee.email,
      jobTitle: employee.job_title,
      department: employee.department,
      employmentType: employee.employment_type,
      phone: employee.phone,
      monthlySalary: Number(employee.monthly_salary),
      joinedAt: employee.joined_at,
      active: employee.active,
    },
  };
}

export async function getPublicCompany(companyId: number): Promise<CompanySettings> {
  return getCompanySettings(companyId);
}
