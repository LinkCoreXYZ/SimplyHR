'use client';

import { HrModuleClient } from '@/components/admin/HrModuleClient';

export function HrModulePage({ moduleKey }: { moduleKey: string }) {
  return (
    <div className="page">
      <HrModuleClient moduleKey={moduleKey} />
    </div>
  );
}
