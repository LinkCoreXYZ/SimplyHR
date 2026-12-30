import type { Metadata } from 'next';
import { PayrollClient } from '@/components/admin/PayrollClient';

export const metadata: Metadata = { title: 'Salary sheet' };

export default function AdminPayrollPage() {
  return <PayrollClient />;
}
