import {Currency} from '@/types/models';

/**
 * Currency Conversion Utility
 * 
 * Rules:
 *  1. Always calculate from a base amount to prevent rounding drift.
 *  2. If from === to, return the amount as is.
 *  3. Fallback to 1 if the specific rate is not found.
 */

export const convertAmount = (
  amount: number,
  fromCurrency: Currency,
  toCurrency: Currency,
  ratesMap: Record<string, number>
): number => {
  if (fromCurrency === toCurrency) return amount;
  
  const key = `${fromCurrency}_${toCurrency}`;
  const rate = ratesMap[key] || 1;
  
  const converted = amount * rate;
  
  // Return fixed to 2 decimal places to avoid floating point issues in UI
  return parseFloat(converted.toFixed(2));
};
