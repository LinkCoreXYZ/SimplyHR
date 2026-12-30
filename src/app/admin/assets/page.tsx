import type { Metadata } from 'next';
import { HrModulePage } from '@/components/HrModulePage';

export const metadata: Metadata = { title: 'Assets' };

export default function Page() {
  return <HrModulePage moduleKey="assets" />;
}
