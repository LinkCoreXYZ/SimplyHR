import { NextResponse } from 'next/server';
import { requireOwnerApi } from '@/lib/api-auth';
import { mapCompany, premiumState, type CompanyRow } from '@/lib/company';
import { query } from '@/lib/db';
import { handleError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireOwnerApi();
    const [companies, employeeCounts, adminCounts, requests] = await Promise.all([
      query<CompanyRow>('SELECT * FROM companies ORDER BY created_at DESC'),
      query<{ company_id: number; count: number }>('SELECT company_id, COUNT(*)::int AS count FROM employees GROUP BY company_id'),
      query<{ company_id: number; count: number }>('SELECT company_id, COUNT(*)::int AS count FROM admins GROUP BY company_id'),
      query<{
        id: number;
        company_id: number;
        requested_by: string;
        email: string;
        message: string;
        status: string;
        created_at: string;
        resolved_at: string | null;
      }>(
        `SELECT id, company_id, requested_by, email, message, status, created_at, resolved_at
         FROM company_requests WHERE kind = 'premium' ORDER BY created_at DESC LIMIT 300`
      ),
    ]);

    const employeeMap = new Map(employeeCounts.map((row) => [row.company_id, row.count]));
    const adminMap = new Map(adminCounts.map((row) => [row.company_id, row.count]));
    const openRequestMap = new Map<number, (typeof requests)[number]>();
    for (const request of requests) {
      if (request.status === 'open' && !openRequestMap.has(request.company_id)) {
        openRequestMap.set(request.company_id, request);
      }
    }

    const now = Date.now();
    const list = companies.map((row) => {
      const company = mapCompany(row);
      const premium = premiumState(row, now);
      const request = openRequestMap.get(company.id) || null;
      return {
        id: company.id,
        name: company.name,
        logo: company.logo,
        createdAt: company.createdAt,
        employeeCount: employeeMap.get(company.id) || 0,
        adminCount: adminMap.get(company.id) || 0,
        premium: {
          ...premium,
          requestedAt: request ? new Date(request.created_at).toISOString() : null,
          requestMessage: request?.message || '',
          requestedBy: request?.requested_by || '',
          requestEmail: request?.email || '',
        },
      };
    });

    return NextResponse.json({
      stats: {
        totalCompanies: list.length,
        premiumCompanies: list.filter((item) => item.premium.active).length,
        freeCompanies: list.filter((item) => !item.premium.active).length,
        openRequests: list.filter((item) => Boolean(item.premium.requestedAt)).length,
        totalEmployees: list.reduce((sum, item) => sum + item.employeeCount, 0),
      },
      requests: requests
        .filter((request) => request.status === 'open')
        .map((request) => ({
          id: request.id,
          companyId: request.company_id,
          companyName: companies.find((company) => company.id === request.company_id)?.name || 'Company',
          requestedBy: request.requested_by,
          email: request.email,
          message: request.message,
          createdAt: new Date(request.created_at).toISOString(),
        })),
      companies: list,
    });
  } catch (error) {
    return handleError(error);
  }
}
