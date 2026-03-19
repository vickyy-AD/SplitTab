import SQLite, {SQLiteDatabase} from 'react-native-sqlite-storage';
import {ALL_SCHEMA_STATEMENTS} from './schema';

// Enable debug logging in development
SQLite.DEBUG(__DEV__);
SQLite.enablePromise(true);

let dbInstance: SQLiteDatabase | null = null;
let dbPromise: Promise<SQLiteDatabase> | null = null;

/**
 * Returns the singleton SQLite DB instance, opening and initialising it on
 * first call. All subsequent calls return the already-open connection.
 * Ensures the database is fully ready (schema created) before resolving.
 */
export async function getDatabase(): Promise<SQLiteDatabase> {
  if (dbInstance) return dbInstance;

  if (dbPromise) return dbPromise; // prevent multiple opens

  dbPromise = SQLite.openDatabase({
    name: 'splittab.db',
    location: 'default',
  }).then(async db => {
    // Enable foreign key support (SQLite disables it by default)
    await db.executeSql('PRAGMA foreign_keys = ON;');

    for (const statement of ALL_SCHEMA_STATEMENTS) {
      await db.executeSql(statement);
    }

    dbInstance = db;
    console.log("DB READY");
    return dbInstance;
  }).catch(error => {
    dbPromise = null;
    throw error;
  });

  return dbPromise;
}

/**
 * Closes the database connection. Useful in tests / app teardown.
 */
export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    dbPromise = null;
  }
}
