import {getDatabase} from '../db';
import {Settlement} from '@/types/models';

function rowsToArray<T>(rows: {length: number; item: (i: number) => T}): T[] {
  const arr: T[] = [];
  for (let i = 0; i < rows.length; i++) {
    arr.push(rows.item(i));
  }
  return arr;
}

export const settlementRepository = {
  async create(settlement: Settlement): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      `INSERT INTO settlements
        (id, groupId, fromUserId, toUserId, amount, currency, note, settledAt, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        settlement.id,
        settlement.groupId,
        settlement.fromUserId,
        settlement.toUserId,
        settlement.amount,
        settlement.currency,
        settlement.note ?? null,
        settlement.settledAt,
        settlement.createdAt,
      ],
    );
  },

  async findByGroup(groupId: string): Promise<(Settlement & {fromName: string, toName: string})[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      `SELECT 
        s.*, 
        u1.displayName AS fromName, 
        u2.displayName AS toName
       FROM settlements s
       JOIN users u1 ON s.fromUserId = u1.id
       JOIN users u2 ON s.toUserId = u2.id
       WHERE s.groupId = ? 
       ORDER BY s.settledAt DESC;`,
      [groupId],
    );
    return rowsToArray<Settlement & {fromName: string, toName: string}>(result.rows);
  },

  async findByMemberPair(
    groupId: string,
    userA: string,
    userB: string,
  ): Promise<Settlement[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      `SELECT * FROM settlements
       WHERE groupId = ?
         AND ((fromUserId = ? AND toUserId = ?) OR (fromUserId = ? AND toUserId = ?))
       ORDER BY settledAt DESC;`,
      [groupId, userA, userB, userB, userA],
    );
    return rowsToArray<Settlement>(result.rows);
  },
};
