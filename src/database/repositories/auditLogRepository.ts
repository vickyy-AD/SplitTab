import {getDatabase} from '../db';
import {AuditLog} from '@/types/models';

function rowsToArray<T>(rows: {length: number; item: (i: number) => T}): T[] {
  const arr: T[] = [];
  for (let i = 0; i < rows.length; i++) {
    arr.push(rows.item(i));
  }
  return arr;
}

export const auditLogRepository = {
  async create(log: AuditLog): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      `INSERT INTO audit_logs
        (id, entityType, entityId, action, performedBy, changes, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [
        log.id,
        log.entityType,
        log.entityId,
        log.action,
        log.performedBy,
        log.changes ?? null,
        log.timestamp,
      ],
    );
  },

  async findByEntity(entityId: string): Promise<AuditLog[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM audit_logs WHERE entityId = ? ORDER BY timestamp ASC;',
      [entityId],
    );
    return rowsToArray<AuditLog>(result.rows);
  },

  async findByGroup(groupId: string, entityType?: 'expense' | 'settlement'): Promise<AuditLog[]> {
    const db = await getDatabase();
    // Join through expenses / settlements to filter by groupId
    const typeFilter = entityType ? `AND al.entityType = '${entityType}'` : '';
    const [result] = await db.executeSql(
      `SELECT al.* FROM audit_logs al
       WHERE (
         (al.entityType = 'expense' AND al.entityId IN (SELECT id FROM expenses WHERE groupId = ?))
         OR
         (al.entityType = 'settlement' AND al.entityId IN (SELECT id FROM settlements WHERE groupId = ?))
       )
       ${typeFilter}
       ORDER BY al.timestamp DESC;`,
      [groupId, groupId],
    );
    return rowsToArray<AuditLog>(result.rows);
  },
};
