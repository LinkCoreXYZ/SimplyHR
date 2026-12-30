export const CURRENCY = (process.env.NEXT_PUBLIC_CURRENCY || 'BDT').toUpperCase();

export function money(value: number | string, decimals?: boolean): string {
  const amount = Number(value) || 0;
  const hasCents = Math.abs(amount % 1) > 0.004;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: CURRENCY,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: decimals || hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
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
