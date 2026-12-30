import type { Metadata } from 'next';
import { StaffAttendanceClient } from '@/components/staff/AttendanceClient';

export const metadata: Metadata = { title: 'My attendance' };

export default function StaffAttendancePage() {
  return <StaffAttendanceClient />;
}
