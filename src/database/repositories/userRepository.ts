import {getDatabase} from '../db';
import {User} from '@/types/models';

export const userRepository = {
  async upsert(user: User): Promise<void> {
    const db = await getDatabase();
    await db.executeSql(
      `INSERT OR REPLACE INTO users
        (id, displayName, email, avatarColor, preferredCurrency, createdAt)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [
        user.id,
        user.displayName,
        user.email,
        user.avatarColor,
        user.preferredCurrency,
        user.createdAt,
      ],
    );
  },

  async findById(id: string): Promise<User | null> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM users WHERE id = ? LIMIT 1;',
      [id],
    );
    if (result.rows.length === 0) {return null;}
    return result.rows.item(0) as User;
  },

  async findByEmail(email: string): Promise<User | null> {
    const db = await getDatabase();
    const [result] = await db.executeSql(
      'SELECT * FROM users WHERE email = ? LIMIT 1;',
      [email],
    );
    if (result.rows.length === 0) {return null;}
    return result.rows.item(0) as User;
  },

  async update(
    id: string,
    patch: Partial<Pick<User, 'displayName' | 'avatarColor' | 'preferredCurrency'>>,
  ): Promise<void> {
    const db = await getDatabase();
    const fields = Object.keys(patch)
      .map(k => `${k} = ?`)
      .join(', ');
    const values = [...Object.values(patch), id];
    await db.executeSql(`UPDATE users SET ${fields} WHERE id = ?;`, values);
  },
};
