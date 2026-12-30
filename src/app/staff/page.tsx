import type { Metadata } from 'next';
import { TodayClient } from '@/components/staff/TodayClient';

export const metadata: Metadata = { title: 'My day' };

export default function StaffTodayPage() {
  return <TodayClient />;
}
