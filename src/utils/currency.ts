/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Formats a number to Bolivian Bolivianos (Bs.) format with thousands separators,
 * completely independent of the user's browser, region, location, or locale settings.
 *
 * Examples:
 *   550 -> "Bs.550"
 *   1200 -> "Bs.1,200"
 */
export function formatCurrency(value: number): string {
  return `Bs.${Math.round(value).toLocaleString('en-US')}`;
}
