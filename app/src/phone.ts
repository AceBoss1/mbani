// Turns a phone number into the "username" part of a Lightning address,
// e.g. 0803 123 4567 in Nigeria -> 2348031234567 -> 2348031234567@<domain>.
//
// Prototype only: nothing here proves the person owns the number. A real
// launch needs an OTP check on a server before the address is registered.

export type Country = { code: 'NG' | 'ZA'; name: string; dial: string; nationalLength: number };

export const COUNTRIES: Country[] = [
  { code: 'NG', name: 'Nigeria', dial: '234', nationalLength: 10 },
  { code: 'ZA', name: 'South Africa', dial: '27', nationalLength: 9 },
];

/** Returns the number in international digits (no +), or null if it doesn't look valid. */
export function normalizePhone(input: string, country: Country): string | null {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith(country.dial)) digits = digits.slice(country.dial.length);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length !== country.nationalLength) return null;
  return country.dial + digits;
}

/** Lightning address username for a normalized number. */
export function usernameForPhone(international: string): string {
  return international;
}

export function formatPhone(international: string): string {
  return `+${international}`;
}
