import type { Metadata } from 'next';
import { StaffLeaveClient } from '@/components/staff/LeaveClient';

export const metadata: Metadata = { title: 'My leave' };

export default function StaffLeavePage() {
  return <StaffLeaveClient />;
}
