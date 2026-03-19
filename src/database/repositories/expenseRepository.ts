import {getDatabase} from '../db';
import {Expense, ExpenseSplit} from '@/types/models';

function rowsToArray<T>(rows: {length: number; item: (i: number) => T}): T[] {
  const arr: T[] = [];
  for (let i = 0; i < rows.length; i++) {
    arr.push(rows.item(i));
  }
  return arr;
}

export const expenseRepository = {
  async create(expense: Expense, splits: ExpenseSplit[]): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      `INSERT INTO expenses
        (id, groupId, description, amount, currency, category, paidBy,
         splitType, receiptImageUri, locationName, locationLat, locationLon,
         date, historicalExchangeRate, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        expense.id,
        expense.groupId,
        expense.description,
        expense.amount,
        expense.currency,
        expense.category,
        expense.paidBy,
        expense.splitType,
        expense.receiptImageUri ?? null,
        expense.locationName ?? null,
        expense.locationLat ?? null,
        expense.locationLon ?? null,
        expense.date,
        expense.historicalExchangeRate ?? null,
        expense.createdAt,
        expense.updatedAt,
      ],
    );

    for (const split of splits) {
      await db.executeSql(
        `INSERT INTO expense_splits
          (id, expenseId, userId, amount, percentage, shares)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [
          split.id,
          split.expenseId,
          split.userId,
          split.amount,
          split.percentage ?? null,
          split.shares ?? null,
        ],
      );
    }
  },

  async findAll(): Promise<Expense[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM expenses ORDER BY date DESC;',
    );
    return rowsToArray<Expense>(result.rows);
  },

  async findByGroup(groupId: string): Promise<Expense[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM expenses WHERE groupId = ? ORDER BY date DESC;',
      [groupId],
    );
    return rowsToArray<Expense>(result.rows);
  },

  async findById(id: string): Promise<Expense | null> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM expenses WHERE id = ? LIMIT 1;',
      [id],
    );
    if (result.rows.length === 0) {return null;}
    return result.rows.item(0) as Expense;
  },

  async getSplits(expenseId: string): Promise<ExpenseSplit[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM expense_splits WHERE expenseId = ?;',
      [expenseId],
    );
    return rowsToArray<ExpenseSplit>(result.rows);
  },

  async update(expense: Expense, splits: ExpenseSplit[]): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      `UPDATE expenses SET
        description = ?, amount = ?, currency = ?, category = ?,
        paidBy = ?, splitType = ?, receiptImageUri = ?, locationName = ?,
        locationLat = ?, locationLon = ?, date = ?, updatedAt = ?
       WHERE id = ?;`,
      [
        expense.description,
        expense.amount,
        expense.currency,
        expense.category,
        expense.paidBy,
        expense.splitType,
        expense.receiptImageUri ?? null,
        expense.locationName ?? null,
        expense.locationLat ?? null,
        expense.locationLon ?? null,
        expense.date,
        expense.updatedAt,
        expense.id,
      ],
    );
    await db.executeSql('DELETE FROM expense_splits WHERE expenseId = ?;', [expense.id]);
    for (const split of splits) {
      await db.executeSql(
        `INSERT INTO expense_splits (id, expenseId, userId, amount, percentage, shares)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [split.id, split.expenseId, split.userId, split.amount, split.percentage ?? null, split.shares ?? null],
      );
    }
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    // CASCADE will remove expense_splits
    await db.executeSql('DELETE FROM expenses WHERE id = ?;', [id]);
  },

  async getAllForDateRange(from: string, to: string): Promise<Expense[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC;',
      [from, to],
    );
    return rowsToArray<Expense>(result.rows);
  },

  async getAllSplitsForGroup(groupId: string): Promise<ExpenseSplit[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      `SELECT s.* FROM expense_splits s
       JOIN expenses e ON s.expenseId = e.id
       WHERE e.groupId = ?;`,
      [groupId],
    );
    return rowsToArray<ExpenseSplit>(result.rows);
  },
};
