// ─────────────────────────────────────────────────────────────
// SplitTab – Core TypeScript Models
// ─────────────────────────────────────────────────────────────

export type Currency = 'INR' | 'USD' | 'EUR';

export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

export type Category =
  | 'Food'
  | 'Travel'
  | 'Utilities'
  | 'Entertainment'
  | 'Other';

export type AuditAction = 'created' | 'edited' | 'deleted' | 'settled';

// ─── User ────────────────────────────────────────────────────

export interface User {
  id: string;
  displayName: string;
  email: string;
  avatarColor: string; // hex color from preset palette
  preferredCurrency: Currency;
  createdAt: string; // ISO 8601
}

// ─── Group ───────────────────────────────────────────────────

export interface Group {
  id: string;
  name: string;
  icon: string; // emoji or icon key
  description?: string;
  createdBy: string; // userId
  isArchived: boolean;
  totalSpend: number;
  lastActivityAt: string; // ISO 8601
  createdAt: string;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  joinedAt: string;
}

// ─── Expense ─────────────────────────────────────────────────

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amount: number;
  currency: Currency;
  category: Category;
  paidBy: string; // userId
  splitType: SplitType;
  receiptImageUri?: string;
  locationName?: string;
  locationLat?: number;
  locationLon?: number;
  date: string; // ISO 8601
  historicalExchangeRate?: number; // rate at time of creation vs user's preferred currency
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSplit {
  id: string;
  expenseId: string;
  userId: string;
  amount: number; // always in expense currency
  percentage?: number;
  shares?: number;
}

// ─── Settlement ──────────────────────────────────────────────

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string; // payer (owes money)
  toUserId: string; // receiver (is owed)
  fromName?: string;
  toName?: string;
  amount: number;
  currency: Currency;
  note?: string;
  settledAt: string; // ISO 8601
  createdAt: string;
}

// ─── Audit Log ───────────────────────────────────────────────

export interface AuditLog {
  id: string;
  entityType: 'expense' | 'settlement';
  entityId: string;
  action: AuditAction;
  performedBy: string; // userId
  changes?: string; // JSON diff string
  timestamp: string; // ISO 8601
}

// ─── Exchange Rate Cache ──────────────────────────────────────

export interface ExchangeRate {
  id: string;
  baseCurrency: Currency;
  targetCurrency: Currency;
  rate: number;
  fetchedAt: string; // ISO 8601
}

// ─── Balance & Settlement Algorithm types ────────────────────

export interface Balance {
  userId: string;
  netAmount: number; // positive = owed money, negative = owes money
}

export interface DebtTransaction {
  from: string; // userId who pays
  to: string; // userId who receives
  amount: number;
  currency: Currency;
}

// ─── Contact (hardcoded directory) ───────────────────────────

export interface Contact {
  id: string;
  displayName: string;
  email: string;
  avatarColor: string;
}
