import type { Metadata } from 'next';
import { ProfileClient } from '@/components/staff/ProfileClient';

export const metadata: Metadata = { title: 'My profile' };

export default function StaffProfilePage() {
  return <ProfileClient />;
}
