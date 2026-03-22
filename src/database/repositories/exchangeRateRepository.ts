import {getDatabase} from '../db';
import {ExchangeRate, Currency} from '@/types/models';
import {isOlderThan24h} from '../../utils/date';

export const exchangeRateRepository = {
  async upsert(rate: ExchangeRate): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      `INSERT OR REPLACE INTO cached_exchange_rates
        (id, baseCurrency, targetCurrency, rate, fetchedAt)
       VALUES (?, ?, ?, ?, ?);`,
      [rate.id, rate.baseCurrency, rate.targetCurrency, rate.rate, rate.fetchedAt],
    );
  },

  async findFresh(
    base: Currency,
    target: Currency,
  ): Promise<ExchangeRate | null> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      `SELECT * FROM cached_exchange_rates
       WHERE baseCurrency = ? AND targetCurrency = ?
       LIMIT 1;`,
      [base, target],
    );
    if (result.rows.length === 0) {return null;}
    const row = result.rows.item(0) as ExchangeRate;
    // Return null if stale so the caller fetches fresh data
    if (isOlderThan24h(row.fetchedAt)) {return null;}
    return row;
  },

  async findAny(base: Currency, target: Currency): Promise<ExchangeRate | null> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      `SELECT * FROM cached_exchange_rates
       WHERE baseCurrency = ? AND targetCurrency = ?
       LIMIT 1;`,
      [base, target],
    );
    if (result.rows.length === 0) {return null;}
    return result.rows.item(0) as ExchangeRate;
  },

  async upsertBulk(base: Currency, rates: Record<string, number>): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    for (const [target, rate] of Object.entries(rates)) {
      const id = `${base}_${target}`;
      await db.executeSql(
        `INSERT OR REPLACE INTO cached_exchange_rates
          (id, baseCurrency, targetCurrency, rate, fetchedAt)
         VALUES (?, ?, ?, ?, ?);`,
        [id, base, target, rate, now],
      );
    }
  },

  async getAllLatest(): Promise<Record<string, number>> {
    const db = await getDatabase();
    const [result] = await db.executeSql('SELECT baseCurrency, targetCurrency, rate FROM cached_exchange_rates;');
    const rates: Record<string, number> = {};
    for (let i = 0; i < result.rows.length; i++) {
      const row = result.rows.item(i);
      rates[`${row.baseCurrency}_${row.targetCurrency}`] = row.rate;
    }
    return rates;
  },
};
