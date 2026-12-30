import { DEFAULT_CURRENCY, isValidCurrency } from '@/lib/preferences';

export let CURRENCY = isValidCurrency(DEFAULT_CURRENCY) ? DEFAULT_CURRENCY : 'USD';

/** Update the currency used by money() across the current browser session. */
export function setCurrency(value: string | null | undefined): void {
  if (typeof value === 'string' && isValidCurrency(value)) CURRENCY = value.trim().toUpperCase();
}

export function money(value: number | string, decimals?: boolean, currency = CURRENCY): string {
  const amount = Number(value) || 0;
  const hasCents = Math.abs(amount % 1) > 0.004;
  const code = isValidCurrency(currency) ? currency.toUpperCase() : CURRENCY;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: decimals || hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(decimals || hasCents ? 2 : 0)}`;
  }
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = [
  ['#e8efff', '#2f54d8'],
  ['#fde9e7', '#c9333a'],
  ['#e3f5ec', '#14784f'],
  ['#fff1d9', '#a96100'],
  ['#efe8ff', '#6440c2'],
  ['#e2f4f6', '#0f7280'],
];

export function avatarColors(seed: string | number): { background: string; color: string } {
  const text = String(seed);
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  const [background, color] = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return { background, color };
}

export function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
