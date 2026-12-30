import type { Metadata } from 'next';
import { LocationsClient } from '@/components/admin/LocationsClient';

export const metadata: Metadata = { title: 'Locations & offices' };

export default function LocationsPage() {
  return <LocationsClient />;
}
