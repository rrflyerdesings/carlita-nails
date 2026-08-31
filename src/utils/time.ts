/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const BOLIVIA_TIMEZONE = 'America/La_Paz';

/**
 * Returns a Date object whose getFullYear/getMonth/getDate/getHours/getMinutes
 * reflect the current wall-clock time in Bolivia, regardless of the device's
 * own timezone.
 */
export function getBoliviaNow(): Date {
  const boliviaTimeStr = new Date().toLocaleString('en-US', { timeZone: BOLIVIA_TIMEZONE });
  return new Date(boliviaTimeStr);
}

/** Parses a label like "3:00 PM" into minutes since midnight (e.g. 900). */
export function parseHourLabelToMinutes(hora: string): number {
  const match = hora.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function getBoliviaTodayStr(): string {
  const now = getBoliviaNow();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
