import type { Metadata } from 'next';
import { AttendanceClient } from '@/components/admin/AttendanceClient';

export const metadata: Metadata = { title: 'Attendance' };

export default function AdminAttendancePage() {
  return <AttendanceClient />;
}
