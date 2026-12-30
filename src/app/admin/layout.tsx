import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { requireAdminPage } from '@/lib/auth';
import { getCompanySettings } from '@/lib/company';
import { query } from '@/lib/db';
import { PreferencesBridge } from '@/lib/preferences-bridge';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireAdminPage();
  const companyId = session.companyId as number;
  let image: string | null = null;
  let name = session.name || 'Admin';
  let company: { name: string; logo: string } | null = null;
  let timezone = '';
  let currency = '';
  try {
    const [rows, companySettings] = await Promise.all([
      query<{ name: string; profile_picture: string }>(
        'SELECT name, profile_picture FROM admin_profiles WHERE email = $1 AND company_id = $2',
        [session.email, companyId]
      ),
      getCompanySettings(companyId),
    ]);
    if (rows[0]) {
      if (rows[0].name) name = rows[0].name;
      image = rows[0].profile_picture || null;
    }
    company = { name: companySettings.name, logo: companySettings.logo };
    timezone = companySettings.timezone;
    currency = companySettings.currency;
  } catch {
    // Use session values when profile or company lookup is unavailable.
  }
  return (
    <AppShell role="admin" user={{ name, email: session.email, id: session.id, image }} company={company}>
      <PreferencesBridge timezone={timezone} currency={currency} />
      {children}
    </AppShell>
  );
}
