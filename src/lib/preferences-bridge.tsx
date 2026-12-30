'use client';

import { useEffect } from 'react';
import { setAppTimezone } from '@/lib/dates';
import { setCurrency } from '@/lib/format';

/**
 * Keeps client-side date and money formatting in sync with the signed-in
 * business settings. Renders no UI.
 */
export function PreferencesBridge({
  timezone,
  currency,
}: {
  timezone?: string | null;
  currency?: string | null;
}) {
  useEffect(() => {
    if (timezone) setAppTimezone(timezone);
    if (currency) setCurrency(currency);
  }, [timezone, currency]);
  return null;
}
