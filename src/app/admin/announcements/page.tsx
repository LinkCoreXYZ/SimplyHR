import type { Metadata } from 'next';
import { HrModulePage } from '@/components/HrModulePage';

export const metadata: Metadata = { title: 'Announcements' };

export default function Page() {
  return <HrModulePage moduleKey="announcements" />;
}
