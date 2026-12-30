import { query } from '@/lib/db';

function cleanEmail(email: string): string {
  return email.trim().toLowerCase();
}

export type AdminAccountRow = {
  id: number;
  company_id: number;
  email: string;
  name: string;
  password_hash: string;
  active: boolean;
  is_owner: boolean;
};

export type AdminAccountListItem = {
  id: number;
  name: string;
  email: string;
  active: boolean;
  isOwner: boolean;
  createdAt: string | null;
  image: string | null;
};

export async function findAdminAccount(email: string): Promise<AdminAccountRow | null> {
  const rows = await query<AdminAccountRow>(
    'SELECT id, company_id, email, name, password_hash, active, is_owner FROM admins WHERE email = $1',
    [cleanEmail(email)]
  );
  return rows[0] || null;
}

export async function getAdminAccountById(id: number, companyId: number): Promise<AdminAccountRow | null> {
  const rows = await query<AdminAccountRow>(
    'SELECT id, company_id, email, name, password_hash, active, is_owner FROM admins WHERE id = $1 AND company_id = $2',
    [id, companyId]
  );
  return rows[0] || null;
}

export async function isActiveAdminAccount(email: string, companyId?: number): Promise<boolean> {
  const account = await findAdminAccount(email);
  if (!account?.active) return false;
  if (companyId !== undefined && account.company_id !== companyId) return false;
  return true;
}

export async function listAdminAccounts(companyId: number): Promise<AdminAccountListItem[]> {
  const rows = await query<{
    id: number;
    name: string;
    email: string;
    active: boolean;
    is_owner: boolean;
    created_at: string | null;
    profile_picture: string | null;
  }>(
    `SELECT a.id, COALESCE(NULLIF(p.name, ''), a.name) AS name, a.email, a.active, a.is_owner,
            to_char(a.created_at, 'YYYY-MM-DD') AS created_at,
            NULLIF(p.profile_picture, '') AS profile_picture
     FROM admins a
     LEFT JOIN admin_profiles p ON p.email = a.email
     WHERE a.company_id = $1
     ORDER BY a.is_owner DESC, a.created_at ASC, a.id ASC`,
    [companyId]
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    active: row.active,
    isOwner: row.is_owner,
    createdAt: row.created_at,
    image: row.profile_picture,
  }));
}

export async function createAdminAccount(input: {
  companyId: number;
  name: string;
  email: string;
  passwordHash: string;
}): Promise<AdminAccountListItem> {
  const rows = await query<{
    id: number;
    name: string;
    email: string;
    active: boolean;
    is_owner: boolean;
    created_at: string;
  }>(
    `INSERT INTO admins (company_id, email, name, password_hash, is_owner)
     VALUES ($1, $2, $3, $4, FALSE)
     RETURNING id, name, email, active, is_owner, to_char(created_at, 'YYYY-MM-DD') AS created_at`,
    [input.companyId, cleanEmail(input.email), input.name, input.passwordHash]
  );
  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    active: row.active,
    isOwner: row.is_owner,
    createdAt: row.created_at,
    image: null,
  };
}

export async function deleteAdminAccount(id: number, companyId: number): Promise<boolean> {
  const rows = await query<{ id: number }>(
    'DELETE FROM admins WHERE id = $1 AND company_id = $2 AND is_owner = FALSE RETURNING id',
    [id, companyId]
  );
  return rows.length > 0;
}

export async function syncAdminAccount(
  email: string,
  companyId: number,
  updates: { name: string; passwordHash: string | null }
): Promise<void> {
  await query(
    `UPDATE admins
     SET name = $3, password_hash = COALESCE($4, password_hash), updated_at = NOW()
     WHERE email = $1 AND company_id = $2`,
    [cleanEmail(email), companyId, updates.name, updates.passwordHash]
  );
}
