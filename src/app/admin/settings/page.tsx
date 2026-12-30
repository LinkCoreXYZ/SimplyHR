import type { Metadata } from 'next';
import { RegionalSettingsClient } from '@/components/RegionalSettingsClient';
import { SettingsClient } from '@/components/SettingsClient';

export const metadata: Metadata = { title: 'Company settings' };

export default function SettingsPage() {
  return (
    <>
      <SettingsClient />
      <RegionalSettingsClient />
    </>
  );
}
