'use client';

import { useEffect } from 'react';
import { setupPwa } from '@/lib/pwa';

export function PwaRegister() {
  useEffect(() => {
    setupPwa();
  }, []);
  return null;
}
