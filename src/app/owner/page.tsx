import type { Metadata } from 'next';
import { OwnerClient } from '@/components/OwnerClient';
import { requireOwnerPage } from '@/lib/auth';

export const metadata: Metadata = { title: 'Platform owner' };
export const dynamic = 'force-dynamic';

export default async function OwnerPage() {
  await requireOwnerPage();
  return <OwnerClient />;
}
