import {create} from 'zustand';
import {
  DebtTransaction,
  Balance,
  Currency,
  Settlement,
} from '@/types/models';
import {settlementRepository} from '@/database/repositories/settlementRepository';
import {computeNetBalances, simplifyDebts} from '@/algorithms/debtSimplification';
import {generateId} from '@/utils/id';
import {auditLogRepository} from '@/database/repositories/auditLogRepository';
import {AuditLog} from '@/types/models';

interface BalancesState {
  balances: Balance[];
  transactions: DebtTransaction[];
  settlements: Settlement[];
  isLoading: boolean;
  error: string | null;
}

interface BalancesActions {
  computeBalances: (
    expenses: Array<{
      paidBy: string;
      splits: Array<{userId: string; amount: number}>;
    }>,
    groupId: string,
    currency: Currency,
  ) => Promise<void>;
  recordSettlement: (
    groupId: string,
    fromUserId: string,
    toUserId: string,
    amount: number,
    currency: Currency,
    note: string | undefined,
    performedBy: string,
  ) => Promise<Settlement>;
  loadSettlements: (groupId: string) => Promise<void>;
  getSettlementsByMemberPair: (
    groupId: string,
    userA: string,
    userB: string,
  ) => Promise<Settlement[]>;
}

export const useBalancesStore = create<BalancesState & BalancesActions>((set, _get) => ({
  balances: [],
  transactions: [],
  settlements: [],
  isLoading: false,
  error: null,

  computeBalances: async (expenses, groupId, currency) => {
    set({isLoading: true});
    try {
      const rawSettlements = await settlementRepository.findByGroup(groupId);
      const netMap = computeNetBalances(expenses, rawSettlements);
      const balances: Balance[] = Object.entries(netMap).map(([userId, netAmount]) => ({
        userId,
        netAmount,
      }));
      const transactions = simplifyDebts(netMap, currency);
      set({balances, transactions, isLoading: false});
    } catch (e) {
      set({error: 'Failed to compute balances.', isLoading: false});
    }
  },

  recordSettlement: async (groupId, fromUserId, toUserId, amount, currency, note, performedBy) => {
    const now = new Date().toISOString();
    const settlement: Settlement = {
      id: generateId(),
      groupId,
      fromUserId,
      toUserId,
      amount,
      currency,
      note,
      settledAt: now,
      createdAt: now,
    };
    await settlementRepository.create(settlement);

    const log: AuditLog = {
      id: generateId(),
      entityType: 'settlement',
      entityId: settlement.id,
      action: 'settled',
      performedBy,
      timestamp: now,
    };
    await auditLogRepository.create(log);

    set(state => ({settlements: [settlement, ...state.settlements]}));
    return settlement;
  },

  loadSettlements: async groupId => {
    const settlements = await settlementRepository.findByGroup(groupId);
    set({settlements});
  },

  getSettlementsByMemberPair: (groupId, userA, userB) =>
    settlementRepository.findByMemberPair(groupId, userA, userB),
}));
