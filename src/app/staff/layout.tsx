import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { requireStaffPage } from '@/lib/auth';
import { getCompanySettings } from '@/lib/company';
import { query } from '@/lib/db';
import { PreferencesBridge } from '@/lib/preferences-bridge';

export const dynamic = 'force-dynamic';

export default async function StaffLayout({ children }: { children: ReactNode }) {
  const session = await requireStaffPage();
  const companyId = session.companyId as number;
  let image: string | null = null;
  let company: { name: string; logo: string } | null = null;
  let timezone = '';
  let currency = '';
  try {
    const [rows, companySettings] = await Promise.all([
      query<{ profile_picture: string }>('SELECT profile_picture FROM employees WHERE id = $1 AND company_id = $2', [
        session.id,
        companyId,
      ]),
      getCompanySettings(companyId),
    ]);
    image = rows[0]?.profile_picture || null;
    company = { name: companySettings.name, logo: companySettings.logo };
    timezone = companySettings.timezone;
    currency = companySettings.currency;
  } catch {
    // Fall back to defaults if the company lookup fails.
  }
  return (
    <AppShell role="staff" user={{ name: session.name || 'Team member', email: session.email, id: session.id, image }} company={company}>
      <PreferencesBridge timezone={timezone} currency={currency} />
      {children}
    </AppShell>
  );
}
