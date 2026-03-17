// ─────────────────────────────────────────────────────────────
// SplitTab – SQLite Schema DDL
// All CREATE TABLE statements use IF NOT EXISTS for idempotency.
// ─────────────────────────────────────────────────────────────

export const CREATE_USERS_TABLE = `
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY NOT NULL,
    displayName TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    avatarColor TEXT NOT NULL,
    preferredCurrency TEXT NOT NULL DEFAULT 'INR',
    createdAt   TEXT NOT NULL
  );
`;

export const CREATE_GROUPS_TABLE = `
  CREATE TABLE IF NOT EXISTS groups (
    id             TEXT PRIMARY KEY NOT NULL,
    name           TEXT NOT NULL,
    icon           TEXT NOT NULL DEFAULT '💰',
    description    TEXT,
    createdBy      TEXT NOT NULL REFERENCES users(id),
    isArchived     INTEGER NOT NULL DEFAULT 0,
    totalSpend     REAL NOT NULL DEFAULT 0,
    lastActivityAt TEXT NOT NULL,
    createdAt      TEXT NOT NULL
  );
`;

export const CREATE_GROUP_MEMBERS_TABLE = `
  CREATE TABLE IF NOT EXISTS group_members (
    id       TEXT PRIMARY KEY NOT NULL,
    groupId  TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    userId   TEXT NOT NULL REFERENCES users(id),
    joinedAt TEXT NOT NULL,
    UNIQUE(groupId, userId)
  );
`;

export const CREATE_EXPENSES_TABLE = `
  CREATE TABLE IF NOT EXISTS expenses (
    id                    TEXT PRIMARY KEY NOT NULL,
    groupId               TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    description           TEXT NOT NULL,
    amount                REAL NOT NULL,
    currency              TEXT NOT NULL,
    category              TEXT NOT NULL,
    paidBy                TEXT NOT NULL REFERENCES users(id),
    splitType             TEXT NOT NULL,
    receiptImageUri       TEXT,
    locationName          TEXT,
    locationLat           REAL,
    locationLon           REAL,
    date                  TEXT NOT NULL,
    historicalExchangeRate REAL,
    createdAt             TEXT NOT NULL,
    updatedAt             TEXT NOT NULL
  );
`;

export const CREATE_EXPENSE_SPLITS_TABLE = `
  CREATE TABLE IF NOT EXISTS expense_splits (
    id         TEXT PRIMARY KEY NOT NULL,
    expenseId  TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    userId     TEXT NOT NULL REFERENCES users(id),
    amount     REAL NOT NULL,
    percentage REAL,
    shares     REAL
  );
`;

export const CREATE_SETTLEMENTS_TABLE = `
  CREATE TABLE IF NOT EXISTS settlements (
    id         TEXT PRIMARY KEY NOT NULL,
    groupId    TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    fromUserId TEXT NOT NULL REFERENCES users(id),
    toUserId   TEXT NOT NULL REFERENCES users(id),
    amount     REAL NOT NULL,
    currency   TEXT NOT NULL,
    note       TEXT,
    settledAt  TEXT NOT NULL,
    createdAt  TEXT NOT NULL
  );
`;

export const CREATE_AUDIT_LOGS_TABLE = `
  CREATE TABLE IF NOT EXISTS audit_logs (
    id          TEXT PRIMARY KEY NOT NULL,
    entityType  TEXT NOT NULL,
    entityId    TEXT NOT NULL,
    action      TEXT NOT NULL,
    performedBy TEXT NOT NULL REFERENCES users(id),
    changes     TEXT,
    timestamp   TEXT NOT NULL
  );
`;

export const CREATE_CACHED_EXCHANGE_RATES_TABLE = `
  CREATE TABLE IF NOT EXISTS cached_exchange_rates (
    id             TEXT PRIMARY KEY NOT NULL,
    baseCurrency   TEXT NOT NULL,
    targetCurrency TEXT NOT NULL,
    rate           REAL NOT NULL,
    fetchedAt      TEXT NOT NULL,
    UNIQUE(baseCurrency, targetCurrency)
  );
`;

/** All schema DDL in dependency order */
export const ALL_SCHEMA_STATEMENTS = [
  CREATE_USERS_TABLE,
  CREATE_GROUPS_TABLE,
  CREATE_GROUP_MEMBERS_TABLE,
  CREATE_EXPENSES_TABLE,
  CREATE_EXPENSE_SPLITS_TABLE,
  CREATE_SETTLEMENTS_TABLE,
  CREATE_AUDIT_LOGS_TABLE,
  CREATE_CACHED_EXCHANGE_RATES_TABLE,
];
