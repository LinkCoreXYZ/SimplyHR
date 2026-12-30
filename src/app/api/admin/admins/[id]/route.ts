import { NextResponse } from 'next/server';
import { deleteAdminAccount, getAdminAccountById } from '@/lib/admin-accounts';
import { requireAdminApi } from '@/lib/api-auth';
import { normalizeEmail } from '@/lib/auth';
import { handleError, HttpError, parseId } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminApi();
    if (!session.isOwner) throw new HttpError('Only the business owner can remove another admin.', 403);
    const id = parseId((await context.params).id);

    const existing = await getAdminAccountById(id, session.companyId);
    if (!existing) throw new HttpError('That admin was not found.', 404);
    if (existing.is_owner) throw new HttpError('The business owner account cannot be removed.', 400);
    if (normalizeEmail(existing.email) === normalizeEmail(session.email)) {
      throw new HttpError('You cannot remove your own admin account.', 400);
    }

    await deleteAdminAccount(id, session.companyId);
    return NextResponse.json({ ok: true, message: `${existing.name}’s admin access was removed.` });
  } catch (error) {
    return handleError(error);
  }
}
