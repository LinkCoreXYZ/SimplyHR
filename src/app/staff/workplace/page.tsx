import type { Metadata } from 'next';
import { StaffWorkplaceClient } from '@/components/StaffWorkplaceClient';

export const metadata: Metadata = { title: 'Workplace' };

export default function StaffWorkplacePage() {
  return <StaffWorkplaceClient />;
}
