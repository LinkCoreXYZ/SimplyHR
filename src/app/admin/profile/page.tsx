import type { Metadata } from 'next';
import { AdminProfileClient } from '@/components/admin/AdminProfileClient';

export const metadata: Metadata = { title: 'My profile' };

export default function AdminProfilePage() {
  return <AdminProfileClient />;
}
