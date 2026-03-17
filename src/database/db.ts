import SQLite, {SQLiteDatabase} from 'react-native-sqlite-storage';
import {ALL_SCHEMA_STATEMENTS} from './schema';

// Enable debug logging in development
SQLite.DEBUG(__DEV__);
SQLite.enablePromise(true);

let _db: SQLiteDatabase | null = null;

/**
 * Returns the singleton SQLite DB instance, opening and initialising it on
 * first call. All subsequent calls return the already-open connection.
 */
export async function getDatabase(): Promise<SQLiteDatabase> {
  if (_db) {
    return _db;
  }

  _db = await SQLite.openDatabase({
    name: 'splittab.db',
    location: 'default',
  });

  await initializeSchema(_db);
  return _db;
}

/**
 * Runs all CREATE TABLE IF NOT EXISTS statements in a single transaction.
 */
async function initializeSchema(db: SQLiteDatabase): Promise<void> {
  await db.transaction(tx => {
    // Enable foreign key support (SQLite disables it by default)
    tx.executeSql('PRAGMA foreign_keys = ON;');

    for (const statement of ALL_SCHEMA_STATEMENTS) {
      tx.executeSql(statement);
    }
  });
}

/**
 * Closes the database connection. Useful in tests / app teardown.
 */
export async function closeDatabase(): Promise<void> {
  if (_db) {
    await _db.close();
    _db = null;
  }
}
