import type { Metadata } from 'next';
import { LeavesClient } from '@/components/admin/LeavesClient';

export const metadata: Metadata = { title: 'Leave requests' };

export default function AdminLeavesPage() {
  return <LeavesClient />;
}
