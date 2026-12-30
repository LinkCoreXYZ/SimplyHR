import type { Metadata } from 'next';
import { AdminsClient } from '@/components/admin/AdminsClient';

export const metadata: Metadata = { title: 'Admins' };
export default function AdminAdminsPage() {
  return <AdminsClient />;
}
