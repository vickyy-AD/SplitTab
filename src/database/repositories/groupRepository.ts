import {getDatabase} from '../db';
import {Group, GroupMember} from '@/types/models';

export const groupRepository = {
  async create(group: Group): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      `INSERT INTO groups
        (id, name, icon, description, createdBy, isArchived, totalSpend, lastActivityAt, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        group.id,
        group.name,
        group.icon,
        group.description ?? null,
        group.createdBy,
        group.isArchived ? 1 : 0,
        group.totalSpend,
        group.lastActivityAt,
        group.createdAt,
      ],
    );
  },

  async findAll(): Promise<Group[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM groups ORDER BY lastActivityAt DESC;',
    );
    return rowsToArray<Group>(result.rows);
  },

  async findById(id: string): Promise<Group | null> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM groups WHERE id = ? LIMIT 1;',
      [id],
    );
    if (result.rows.length === 0) {return null;}
    const row = result.rows.item(0);
    return {...row, isArchived: row.isArchived === 1};
  },

  async update(id: string, patch: Partial<Group>): Promise<void> {
    const db = await getDatabase();
    const {isArchived, ...rest} = patch;
    const patchResolved: Record<string, unknown> = {...rest};
    if (isArchived !== undefined) {
      patchResolved.isArchived = isArchived ? 1 : 0;
    }
    const fields = Object.keys(patchResolved)
      .map(k => `${k} = ?`)
      .join(', ');
    const values = [...Object.values(patchResolved), id];
    await db.executeSql(`UPDATE groups SET ${fields} WHERE id = ?;`, values);
  },

  async setArchived(id: string, archived: boolean): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      'UPDATE groups SET isArchived = ? WHERE id = ?;',
      [archived ? 1 : 0, id],
    );
  },

  async updateTotalSpend(id: string, totalSpend: number): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      'UPDATE groups SET totalSpend = ?, lastActivityAt = ? WHERE id = ?;',
      [totalSpend, new Date().toISOString(), id],
    );
  },

  // ─── Members ────────────────────────────────────────────────

  async ensureUserExists(userId: string, displayName?: string): Promise<void> {
    const db = await getDatabase();
    
    let name = displayName;
    if (!name) {
      if (userId.startsWith('contact_')) {
        const {CONTACTS} = require('@/constants/contacts');
        const contact = (CONTACTS as any[]).find(c => c.id === userId);
        name = contact?.displayName || 'Unknown User';
      } else {
        name = userId; // Fallback for real users or system accounts
      }
    }

    await db.executeSql(
      `INSERT OR IGNORE INTO users 
       (id, displayName, email, avatarColor, preferredCurrency, createdAt)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        name,
        userId.includes('@') ? userId : `${userId}@dummy.com`,
        '#cccccc',
        'INR',
        new Date().toISOString(),
      ]
    );
  },

  async addMember(member: GroupMember): Promise<void> {
    const db = await getDatabase();
    
    // Ensure the user exists to prevent foreign key constraint failures
    await this.ensureUserExists(member.userId);

    await db.executeSql(
      `INSERT OR IGNORE INTO group_members (id, groupId, userId, joinedAt)
       VALUES (?, ?, ?, ?);`,
      [member.id, member.groupId, member.userId, member.joinedAt],
    );
  },

  async getMembersForGroup(groupId: string): Promise<GroupMember[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM group_members WHERE groupId = ?;',
      [groupId],
    );
    return rowsToArray<GroupMember>(result.rows);
  },

  async getMembersWithNames(groupId: string): Promise<(GroupMember & {displayName: string})[]> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      `SELECT gm.*, u.displayName 
       FROM group_members gm
       JOIN users u ON gm.userId = u.id
       WHERE gm.groupId = ?;`,
      [groupId],
    );
    return rowsToArray<GroupMember & {displayName: string}>(result.rows);
  },
};

function rowsToArray<T>(rows: {length: number; item: (i: number) => T}): T[] {
  const arr: T[] = [];
  for (let i = 0; i < rows.length; i++) {
    arr.push(rows.item(i));
  }
  return arr;
}
