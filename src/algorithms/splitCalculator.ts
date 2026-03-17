/**
 * Split Calculator
 *
 * Given an expense amount and list of member IDs, calculates
 * the ExpenseSplit array for each of the 4 split types.
 */

import {ExpenseSplit, SplitType} from '@/types/models';
import {generateId} from '@/utils/id';

export interface SplitInput {
  expenseId: string;
  amount: number; // total expense amount
  memberIds: string[];
  type: SplitType;
  /** For 'exact': map of userId → exact amount */
  exactAmounts?: Record<string, number>;
  /** For 'percentage': map of userId → percentage (must sum to ~100) */
  percentages?: Record<string, number>;
  /** For 'shares': map of userId → share count */
  shares?: Record<string, number>;
}

/**
 * Returns a validated array of ExpenseSplit objects.
 * Adjusts for rounding errors on the last member.
 */
export function calculateSplits(input: SplitInput): ExpenseSplit[] {
  const {expenseId, amount, memberIds, type} = input;

  switch (type) {
    case 'equal':
      return equalSplit(expenseId, amount, memberIds);
    case 'exact':
      return exactSplit(expenseId, amount, memberIds, input.exactAmounts ?? {});
    case 'percentage':
      return percentageSplit(expenseId, amount, memberIds, input.percentages ?? {});
    case 'shares':
      return sharesSplit(expenseId, amount, memberIds, input.shares ?? {});
  }
}

function equalSplit(
  expenseId: string,
  total: number,
  memberIds: string[],
): ExpenseSplit[] {
  const perPerson = parseFloat((total / memberIds.length).toFixed(2));
  let assigned = 0;

  return memberIds.map((userId, idx) => {
    const isLast = idx === memberIds.length - 1;
    const splitAmount = isLast
      ? parseFloat((total - assigned).toFixed(2))
      : perPerson;
    assigned += splitAmount;
    return {id: generateId(), expenseId, userId, amount: splitAmount};
  });
}

function exactSplit(
  expenseId: string,
  _total: number,
  memberIds: string[],
  exactAmounts: Record<string, number>,
): ExpenseSplit[] {
  return memberIds.map(userId => ({
    id: generateId(),
    expenseId,
    userId,
    amount: parseFloat((exactAmounts[userId] ?? 0).toFixed(2)),
  }));
}

function percentageSplit(
  expenseId: string,
  total: number,
  memberIds: string[],
  percentages: Record<string, number>,
): ExpenseSplit[] {
  let assigned = 0;
  return memberIds.map((userId, idx) => {
    const isLast = idx === memberIds.length - 1;
    const pct = percentages[userId] ?? 0;
    const splitAmount = isLast
      ? parseFloat((total - assigned).toFixed(2))
      : parseFloat(((total * pct) / 100).toFixed(2));
    assigned += splitAmount;
    return {
      id: generateId(),
      expenseId,
      userId,
      amount: splitAmount,
      percentage: pct,
    };
  });
}

function sharesSplit(
  expenseId: string,
  total: number,
  memberIds: string[],
  sharesMap: Record<string, number>,
): ExpenseSplit[] {
  const totalShares = memberIds.reduce(
    (sum, uid) => sum + (sharesMap[uid] ?? 1),
    0,
  );
  let assigned = 0;
  return memberIds.map((userId, idx) => {
    const isLast = idx === memberIds.length - 1;
    const userShares = sharesMap[userId] ?? 1;
    const splitAmount = isLast
      ? parseFloat((total - assigned).toFixed(2))
      : parseFloat(((total * userShares) / totalShares).toFixed(2));
    assigned += splitAmount;
    return {
      id: generateId(),
      expenseId,
      userId,
      amount: splitAmount,
      shares: userShares,
    };
  });
}
