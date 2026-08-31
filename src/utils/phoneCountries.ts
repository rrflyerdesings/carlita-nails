/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PhoneCountry {
  code: string; // ISO country code
  name: string;
  flag: string;
  dialCode: string; // without "+"
}

// Countries enabled for the client's phone field. Add more here as needed —
// this is intentionally a short, curated list rather than every country.
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: 'BO', name: 'Bolivia', flag: '🇧🇴', dialCode: '591' },
  { code: 'DO', name: 'República Dominicana', flag: '🇩🇴', dialCode: '1' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', dialCode: '54' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸', dialCode: '1' },
];

export const DEFAULT_PHONE_COUNTRY = PHONE_COUNTRIES[0]; // Bolivia, where the business is based

/**
 * Given a previously-saved phone string like "+591 78548482", figures out which
 * configured country it belongs to and splits it back into { country, localNumber }.
 * Falls back to the default country if nothing matches (e.g. empty or freeform text).
 */
export function parseStoredPhone(stored: string): { country: PhoneCountry; localNumber: string } {
  const digits = (stored || '').replace(/\D/g, '');
  if (!digits) {
    return { country: DEFAULT_PHONE_COUNTRY, localNumber: '' };
  }
  // Check longest dial codes first to avoid a shorter code matching a longer one's prefix.
  const sorted = [...PHONE_COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length);
  for (const country of sorted) {
    if (digits.startsWith(country.dialCode)) {
      return { country, localNumber: digits.slice(country.dialCode.length) };
    }
  }
  return { country: DEFAULT_PHONE_COUNTRY, localNumber: digits };
}

/** Formats a country + local number into the stored string, e.g. "+591 78548482". */
export function formatPhone(country: PhoneCountry, localNumber: string): string {
  const cleanLocal = localNumber.replace(/\D/g, '');
  if (!cleanLocal) return '';
  return `+${country.dialCode} ${cleanLocal}`;
}
