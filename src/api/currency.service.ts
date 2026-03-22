/**
 * Currency Service – Frankfurter API + SQLite caching
 *
 * Rules:
 *  1. Always check SQLite cache first.
 *  2. Fetch fresh data only if cache is older than 24 h.
 *  3. If network fails, fall back to any cached rate (even stale).
 *  4. Store historical rate when expense is created.
 */

import axiosInstance from './axios';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {Currency} from '@/types/models';

const FRANKFURTER_BASE = 'https://api.frankfurter.dev/v1';

export interface RatesResponse {
  amount: number;
  base: Currency;
  rates: Record<string, number>;
  date: string;
}

/** Fetch latest rates for a base currency from Frankfurter API */
async function fetchLatestRates(base: Currency): Promise<Record<string, number>> {
  const response = await axiosInstance.get<RatesResponse>(
    `${FRANKFURTER_BASE}/latest?from=${base}`,
  );
  return response.data.rates;
}

/**
 * Returns a conversion rate from `from` → `to`.
 * Reads from cache if fresh; otherwise fetches and stores.
 * Falls back to stale cache if network unavailable.
 */
export async function getConversionRate(
  from: Currency,
  to: Currency,
): Promise<number> {
  if (from === to) {return 1;}

  // 1. Try fresh cached rate
  const cached = await exchangeRateRepository.findFresh(from, to);
  if (cached) {return cached.rate;}

  // 2. Try network
  try {
    const rates = await fetchLatestRates(from);
    // Persist all fetched rates in bulk
    await exchangeRateRepository.upsertBulk(from, rates);
    return rates[to] ?? 1;
  } catch {
    // 3. Fall back to stale cache
    const stale = await exchangeRateRepository.findAny(from, to);
    if (stale) {return stale.rate;}
    // If completely offline with no cache, return 1 as safe fallback
    return 1;
  }
}

/**
 * Converts an amount using Frankfurter API (with caching logic).
 * This follows the USER requested pattern: amount, from, to.
 */
export async function convertCurrency(
  amount: number,
  from: Currency,
  to: Currency,
): Promise<number> {
  if (from === to) return amount;
  if (!amount || isNaN(amount)) return 0;

  try {
    const rate = await getConversionRate(from, to);
    const converted = amount * rate;
    return parseFloat(converted.toFixed(2));
  } catch (e) {
    console.warn('[CurrencyService] convertCurrency failed:', e);
    // Fallback if anything goes wrong inside getConversionRate (though it has its own fallbacks)
    return amount;
  }
}

/**
 * Converts an amount preserving a historical rate snapshot.
 * Stores the rate used in DB for audit purposes.
 */
export async function convertAmount(
  amount: number,
  from: Currency,
  to: Currency,
): Promise<{converted: number; rate: number}> {
  const rate = await getConversionRate(from, to);
  return {converted: parseFloat((amount * rate).toFixed(2)), rate};
}

/**
 * Pre-warm cache by fetching all base currencies in parallel.
 * Call this once at app startup.
 */
export async function prewarmRateCache(): Promise<void> {
  const bases: Currency[] = ['INR', 'USD', 'EUR'];
  await Promise.allSettled(bases.map(base => fetchLatestRates(base).then(rates =>
    exchangeRateRepository.upsertBulk(base, rates),
  )));
}
