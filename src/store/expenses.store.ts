import { create } from 'zustand';
import { Expense, ExpenseSplit, AuditLog } from '@/types/models';
import { expenseRepository } from '@/database/repositories/expenseRepository';
import { auditLogRepository } from '@/database/repositories/auditLogRepository';
import { getDatabase } from '@/database/db';
import { generateId } from '@/utils/id';

interface ExpensesState {
  expenses: Expense[];
  splitsByExpense: Record<string, ExpenseSplit[]>;
  isLoading: boolean;
  error: string | null;
}

interface ExpensesActions {
  loadExpenses: () => Promise<void>;
  addExpense: (
    expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>,
    splits: Omit<ExpenseSplit, 'id'>[],
    performedBy: string,
  ) => Promise<Expense>;
  editExpense: (
    expense: Expense,
    splits: ExpenseSplit[],
    performedBy: string,
  ) => Promise<void>;
  deleteExpense: (expenseId: string, performedBy: string) => Promise<void>;
  loadSplits: (expenseId: string) => Promise<void>;
  getSplitsForExpense: (expenseId: string) => ExpenseSplit[];
  getAuditLog: (expenseId: string) => Promise<AuditLog[]>;
  getTotalPaid: (userId: string) => number;
}

export const useExpensesStore = create<ExpensesState & ExpensesActions>((set, get) => ({
  expenses: [],
  splitsByExpense: {},
  isLoading: false,
  error: null,

  loadExpenses: async () => {
    if (get().expenses.length > 0) {
      return;
    }

    set({ isLoading: true, error: null });
    try {
      await getDatabase(); // ensure DB ready
      const expenses = await expenseRepository.findAll();
      set({ expenses });
    } catch (e) {
      set({ error: 'Failed to load expenses.' });
    } finally {
      set({ isLoading: false });
    }
  },

  addExpense: async (expenseData, splitsData, performedBy) => {
    const now = new Date().toISOString();
    const expense: Expense = {
      ...expenseData,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    const splits: ExpenseSplit[] = splitsData.map(s => ({
      ...s,
      id: generateId(),
      expenseId: expense.id,
    }));

    await expenseRepository.create(expense, splits);

    // Write audit log
    const log: AuditLog = {
      id: generateId(),
      entityType: 'expense',
      entityId: expense.id,
      action: 'created',
      performedBy,
      timestamp: now,
    };
    await auditLogRepository.create(log);

    set(state => ({ expenses: [expense, ...state.expenses] }));

    // Sync store with newly created splits
    await get().loadSplits(expense.id);

    return expense;
  },

  editExpense: async (expense, splits, performedBy) => {
    const prev = get().expenses.find(e => e.id === expense.id);
    const updated = { ...expense, updatedAt: new Date().toISOString() };
    await expenseRepository.update(updated, splits);

    const log: AuditLog = {
      id: generateId(),
      entityType: 'expense',
      entityId: expense.id,
      action: 'edited',
      performedBy,
      changes: JSON.stringify({ before: prev, after: updated }),
      timestamp: updated.updatedAt,
    };
    await auditLogRepository.create(log);

    set(state => ({
      expenses: state.expenses.map(e => (e.id === updated.id ? updated : e)),
    }));

    // Sync store with updated splits
    await get().loadSplits(expense.id);
  },

  deleteExpense: async (expenseId, performedBy) => {
    await expenseRepository.delete(expenseId);

    const log: AuditLog = {
      id: generateId(),
      entityType: 'expense',
      entityId: expenseId,
      action: 'deleted',
      performedBy,
      timestamp: new Date().toISOString(),
    };
    await auditLogRepository.create(log);

    set(state => {
      const newSplits = { ...state.splitsByExpense };
      delete newSplits[expenseId];
      return {
        expenses: state.expenses.filter(e => e.id !== expenseId),
        splitsByExpense: newSplits,
      };
    });
  },

  loadSplits: async expenseId => {
    try {
      const splits = await expenseRepository.getSplits(expenseId);

      set(state => ({
        splitsByExpense: {
          ...state.splitsByExpense,
          [expenseId]: [...splits], // 👈 force new reference
        },
      }));
    } catch (e) {
      console.warn('[ExpensesStore] Failed to load splits:', e);
    }
  },

  getSplitsForExpense: expenseId => get().splitsByExpense[expenseId] || [],

  getAuditLog: expenseId =>
    auditLogRepository.findByEntity(expenseId),

  getTotalPaid: userId =>
    get().expenses
      .filter(e => e.paidBy === userId)
      .reduce((sum, e) => sum + e.amount, 0),
}));
