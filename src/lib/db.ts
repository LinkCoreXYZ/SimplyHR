import { Pool, type PoolClient, type QueryResultRow } from 'pg';

type DbGlobal = typeof globalThis & {
  __linkcorePool?: Pool;
  __linkcoreSchema?: Promise<void>;
};

const dbGlobal = globalThis as DbGlobal;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  logo TEXT NOT NULL DEFAULT '',
  support_email TEXT NOT NULL DEFAULT 'info@linkcore.xyz',
  work_days INTEGER[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,6],
  shift_start TEXT NOT NULL DEFAULT '09:00',
  shift_end TEXT NOT NULL DEFAULT '18:00',
  break_minutes INTEGER NOT NULL DEFAULT 60,
  late_grace_minutes INTEGER NOT NULL DEFAULT 10,
  overtime_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  overtime_multiplier NUMERIC(5,2) NOT NULL DEFAULT 1.50,
  timezone TEXT NOT NULL DEFAULT 'Asia/Dhaka',
  currency TEXT NOT NULL DEFAULT 'BDT',
  premium_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  is_owner BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS admins_company_idx ON admins (company_id);

CREATE TABLE IF NOT EXISTS admin_profiles (
  email TEXT PRIMARY KEY,
  company_id INTEGER,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  profile_picture TEXT NOT NULL DEFAULT '',
  marital_status TEXT NOT NULL DEFAULT '',
  education TEXT NOT NULL DEFAULT '',
  father_name TEXT NOT NULL DEFAULT '',
  mother_name TEXT NOT NULL DEFAULT '',
  present_address TEXT NOT NULL DEFAULT '',
  permanent_address TEXT NOT NULL DEFAULT '',
  blood_group TEXT NOT NULL DEFAULT '',
  emergency_contact_name TEXT NOT NULL DEFAULT '',
  emergency_contact_number TEXT NOT NULL DEFAULT '',
  nid_number TEXT NOT NULL DEFAULT '',
  passport_number TEXT NOT NULL DEFAULT '',
  date_of_birth DATE,
  gender TEXT NOT NULL DEFAULT '',
  password_hash TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  job_title TEXT NOT NULL DEFAULT 'Team member',
  department TEXT NOT NULL DEFAULT '',
  employment_type TEXT NOT NULL DEFAULT 'Full-time',
  phone TEXT NOT NULL DEFAULT '',
  profile_picture TEXT NOT NULL DEFAULT '',
  marital_status TEXT NOT NULL DEFAULT '',
  education TEXT NOT NULL DEFAULT '',
  father_name TEXT NOT NULL DEFAULT '',
  mother_name TEXT NOT NULL DEFAULT '',
  present_address TEXT NOT NULL DEFAULT '',
  permanent_address TEXT NOT NULL DEFAULT '',
  blood_group TEXT NOT NULL DEFAULT '',
  emergency_contact_name TEXT NOT NULL DEFAULT '',
  emergency_contact_number TEXT NOT NULL DEFAULT '',
  nid_number TEXT NOT NULL DEFAULT '',
  passport_number TEXT NOT NULL DEFAULT '',
  date_of_birth DATE,
  gender TEXT NOT NULL DEFAULT '',
  monthly_salary NUMERIC(12,2) NOT NULL DEFAULT 0,
  joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS employees_company_idx ON employees (company_id, active);

CREATE TABLE IF NOT EXISTS locations (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS locations_company_idx ON locations (company_id, is_default DESC, id ASC);

ALTER TABLE companies ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Dhaka';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'BDT';

ALTER TABLE employees ADD COLUMN IF NOT EXISTS location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS nid_number TEXT NOT NULL DEFAULT '';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS passport_number TEXT NOT NULL DEFAULT '';

ALTER TABLE admin_profiles ADD COLUMN IF NOT EXISTS nid_number TEXT NOT NULL DEFAULT '';
ALTER TABLE admin_profiles ADD COLUMN IF NOT EXISTS passport_number TEXT NOT NULL DEFAULT '';

INSERT INTO locations (company_id, name, is_default)
SELECT c.id, 'Head office', TRUE FROM companies c
WHERE NOT EXISTS (SELECT 1 FROM locations l WHERE l.company_id = c.id);

UPDATE employees e SET location_id = l.id
FROM locations l
WHERE e.company_id = l.company_id AND e.location_id IS NULL AND l.is_default = TRUE;

CREATE TABLE IF NOT EXISTS attendance (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  clock_in TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  clock_out TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (employee_id, work_date)
);
CREATE INDEX IF NOT EXISTS attendance_company_date_idx ON attendance (company_id, work_date);

CREATE TABLE IF NOT EXISTS attendance_breaks (
  id SERIAL PRIMARY KEY,
  attendance_id INTEGER NOT NULL REFERENCES attendance(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS attendance_breaks_attendance_idx ON attendance_breaks (attendance_id);

CREATE TABLE IF NOT EXISTS leave_requests (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  paid BOOLEAN NOT NULL DEFAULT FALSE,
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS leave_requests_company_idx ON leave_requests (company_id, status, created_at);
CREATE INDEX IF NOT EXISTS leave_requests_employee_idx ON leave_requests (employee_id, start_date);

CREATE TABLE IF NOT EXISTS payroll_entries (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  base_salary NUMERIC(12,2) NOT NULL,
  working_days INTEGER NOT NULL,
  expected_days INTEGER NOT NULL,
  present_days INTEGER NOT NULL,
  leave_days INTEGER NOT NULL,
  absent_days INTEGER NOT NULL,
  daily_rate NUMERIC(12,2) NOT NULL,
  absence_deduction NUMERIC(12,2) NOT NULL,
  bonus NUMERIC(12,2) NOT NULL DEFAULT 0,
  other_deduction NUMERIC(12,2) NOT NULL DEFAULT 0,
  overtime_days NUMERIC(8,2) NOT NULL DEFAULT 0,
  overtime_hours NUMERIC(8,2) NOT NULL DEFAULT 0,
  overtime_pay NUMERIC(12,2) NOT NULL DEFAULT 0,
  net_salary NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (employee_id, month)
);
CREATE INDEX IF NOT EXISTS payroll_entries_company_idx ON payroll_entries (company_id, month);

CREATE TABLE IF NOT EXISTS company_requests (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  requested_by TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'premium',
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS company_requests_company_idx ON company_requests (company_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS hr_records (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  module TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS hr_records_company_module_idx ON hr_records (company_id, module, updated_at DESC);
`;

function getPool(): Pool {
  if (!dbGlobal.__linkcorePool) {
    const connectionString =
      process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set. Add your PostgreSQL connection string to the environment.');
    }
    const configuredMax = Number(process.env.DB_POOL_MAX);
    const max = Number.isFinite(configuredMax) && configuredMax > 0 ? Math.min(10, Math.floor(configuredMax)) : 3;
    dbGlobal.__linkcorePool = new Pool({
      connectionString,
      max,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 15_000,
    });
    dbGlobal.__linkcorePool.on('error', (error) => {
      console.error('Unexpected PostgreSQL pool error', error);
    });
  }
  return dbGlobal.__linkcorePool;
}

export async function ensureSchema(): Promise<void> {
  if (!dbGlobal.__linkcoreSchema) {
    dbGlobal.__linkcoreSchema = (async () => {
      const pool = getPool();
      await pool.query(SCHEMA_SQL);
    })().catch((error) => {
      dbGlobal.__linkcoreSchema = undefined;
      throw error;
    });
  }
  await dbGlobal.__linkcoreSchema;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureSchema();
  const result = await getPool().query<T>(text, params);
  return result.rows;
}

export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
