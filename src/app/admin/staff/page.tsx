import type { Metadata } from 'next';
import { StaffClient } from '@/components/admin/StaffClient';

export const metadata: Metadata = { title: 'Staff' };

export default function AdminStaffPage() {
  return <StaffClient />;
}
