export const DEFAULT_TIMEZONE = process.env.APP_TIMEZONE?.trim() || 'Asia/Dhaka';
export const DEFAULT_CURRENCY = (process.env.NEXT_PUBLIC_CURRENCY || 'BDT').toUpperCase();

export type CurrencyOption = { code: string; label: string };

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'BDT', label: 'BDT — Bangladeshi taka' },
  { code: 'INR', label: 'INR — Indian rupee' },
  { code: 'PKR', label: 'PKR — Pakistani rupee' },
  { code: 'LKR', label: 'LKR — Sri Lankan rupee' },
  { code: 'NPR', label: 'NPR — Nepalese rupee' },
  { code: 'AED', label: 'AED — UAE dirham' },
  { code: 'SAR', label: 'SAR — Saudi riyal' },
  { code: 'QAR', label: 'QAR — Qatari riyal' },
  { code: 'KWD', label: 'KWD — Kuwaiti dinar' },
  { code: 'BHD', label: 'BHD — Bahraini dinar' },
  { code: 'OMR', label: 'OMR — Omani rial' },
  { code: 'USD', label: 'USD — US dollar' },
  { code: 'CAD', label: 'CAD — Canadian dollar' },
  { code: 'GBP', label: 'GBP — British pound' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'CHF', label: 'CHF — Swiss franc' },
  { code: 'SEK', label: 'SEK — Swedish krona' },
  { code: 'NOK', label: 'NOK — Norwegian krone' },
  { code: 'DKK', label: 'DKK — Danish krone' },
  { code: 'PLN', label: 'PLN — Polish złoty' },
  { code: 'TRY', label: 'TRY — Turkish lira' },
  { code: 'RUB', label: 'RUB — Russian ruble' },
  { code: 'JPY', label: 'JPY — Japanese yen' },
  { code: 'CNY', label: 'CNY — Chinese yuan' },
  { code: 'HKD', label: 'HKD — Hong Kong dollar' },
  { code: 'TWD', label: 'TWD — New Taiwan dollar' },
  { code: 'KRW', label: 'KRW — South Korean won' },
  { code: 'SGD', label: 'SGD — Singapore dollar' },
  { code: 'MYR', label: 'MYR — Malaysian ringgit' },
  { code: 'IDR', label: 'IDR — Indonesian rupiah' },
  { code: 'THB', label: 'THB — Thai baht' },
  { code: 'VND', label: 'VND — Vietnamese đồng' },
  { code: 'PHP', label: 'PHP — Philippine peso' },
  { code: 'AUD', label: 'AUD — Australian dollar' },
  { code: 'NZD', label: 'NZD — New Zealand dollar' },
  { code: 'ZAR', label: 'ZAR — South African rand' },
  { code: 'NGN', label: 'NGN — Nigerian naira' },
  { code: 'KES', label: 'KES — Kenyan shilling' },
  { code: 'EGP', label: 'EGP — Egyptian pound' },
  { code: 'MAD', label: 'MAD — Moroccan dirham' },
  { code: 'BRL', label: 'BRL — Brazilian real' },
  { code: 'MXN', label: 'MXN — Mexican peso' },
  { code: 'ARS', label: 'ARS — Argentine peso' },
  { code: 'CLP', label: 'CLP — Chilean peso' },
  { code: 'COP', label: 'COP — Colombian peso' },
];

export const FALLBACK_TIMEZONES = [
  'Asia/Dhaka',
  'Asia/Kolkata',
  'Asia/Karachi',
  'Asia/Colombo',
  'Asia/Kathmandu',
  'Asia/Dubai',
  'Asia/Riyadh',
  'Asia/Qatar',
  'Asia/Kuwait',
  'Asia/Singapore',
  'Asia/Kuala_Lumpur',
  'Asia/Jakarta',
  'Asia/Bangkok',
  'Asia/Manila',
  'Asia/Hong_Kong',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Taipei',
  'Europe/London',
  'Europe/Dublin',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Madrid',
  'Europe/Rome',
  'Europe/Amsterdam',
  'Europe/Stockholm',
  'Europe/Oslo',
  'Europe/Copenhagen',
  'Europe/Warsaw',
  'Europe/Istanbul',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'America/Vancouver',
  'America/Mexico_City',
  'America/Sao_Paulo',
  'Africa/Cairo',
  'Africa/Lagos',
  'Africa/Nairobi',
  'Africa/Johannesburg',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Australia/Perth',
  'Pacific/Auckland',
  'UTC',
];

export function isValidTimezone(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const timeZone = value.trim();
  if (!timeZone || timeZone.length > 80) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function normalizeTimezone(value: unknown): string {
  if (typeof value === 'string') {
    const timeZone = value.trim();
    if (isValidTimezone(timeZone)) return timeZone;
  }
  return isValidTimezone(DEFAULT_TIMEZONE) ? DEFAULT_TIMEZONE : 'UTC';
}

export function isValidCurrency(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const code = value.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return false;
  try {
    new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(1);
    return true;
  } catch {
    return false;
  }
}

export function normalizeCurrency(value: unknown): string {
  if (typeof value === 'string') {
    const code = value.trim().toUpperCase();
    if (isValidCurrency(code)) return code;
  }
  return isValidCurrency(DEFAULT_CURRENCY) ? DEFAULT_CURRENCY : 'USD';
}

export function currencyLabel(code: string): string {
  const upper = normalizeCurrency(code);
  const found = CURRENCY_OPTIONS.find((item) => item.code === upper);
  if (found) return found.label;
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'currency' }).of(upper);
    return name ? `${upper} — ${name}` : upper;
  } catch {
    return upper;
  }
}

export function timezoneLabelLong(timeZone: string): string {
  const safe = normalizeTimezone(timeZone);
  return safe.replace(/_/g, ' ');
}
