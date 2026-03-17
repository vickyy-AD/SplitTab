/**
 * Debt Simplification Algorithm
 *
 * Minimises the number of transactions needed to settle all debts in a group.
 * Handles circular debts by resolving net positions first.
 *
 * Algorithm:
 *  1. Compute net balance for each member (positive = owed, negative = owes)
 *  2. Use a greedy two-pointer approach: match largest creditor with largest debtor
 *  3. Continue until all balances are resolved (within floating-point epsilon)
 */

import {DebtTransaction, Currency} from '@/types/models';

const EPSILON = 0.001; // floating-point tolerance

/**
 * Given a map of userId → netBalance (+ means owed money, - means owes money)
 * and a settlement currency, returns the minimal list of transactions.
 */
export function simplifyDebts(
  balances: Record<string, number>,
  currency: Currency,
): DebtTransaction[] {
  const transactions: DebtTransaction[] = [];

  // Build mutable arrays of creditors (net > 0) and debtors (net < 0)
  const credits: Array<{userId: string; amount: number}> = [];
  const debts: Array<{userId: string; amount: number}> = [];

  for (const [userId, net] of Object.entries(balances)) {
    if (net > EPSILON) {
      credits.push({userId, amount: net});
    } else if (net < -EPSILON) {
      debts.push({userId, amount: -net}); // store as positive value
    }
  }

  // Sort descending so we always match largest amounts first
  credits.sort((a, b) => b.amount - a.amount);
  debts.sort((a, b) => b.amount - a.amount);

  let ci = 0;
  let di = 0;

  while (ci < credits.length && di < debts.length) {
    const creditor = credits[ci];
    const debtor = debts[di];

    const settleAmount = Math.min(creditor.amount, debtor.amount);
    const rounded = parseFloat(settleAmount.toFixed(2));

    if (rounded > EPSILON) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: rounded,
        currency,
      });
    }

    creditor.amount -= settleAmount;
    debtor.amount -= settleAmount;

    if (creditor.amount < EPSILON) {ci++;}
    if (debtor.amount < EPSILON) {di++;}
  }

  return transactions;
}

/**
 * Computes net balances for all group members from raw expense and settlement data.
 *
 * @param expenses  Array of {paidBy, splits: [{userId, amount}]}
 * @param settlements Array of {fromUserId, toUserId, amount}
 */
export function computeNetBalances(
  expenses: Array<{
    paidBy: string;
    splits: Array<{userId: string; amount: number}>;
  }>,
  settlements: Array<{fromUserId: string; toUserId: string; amount: number}>,
): Record<string, number> {
  const balances: Record<string, number> = {};

  const add = (userId: string, delta: number) => {
    balances[userId] = (balances[userId] ?? 0) + delta;
  };

  for (const expense of expenses) {
    const total = expense.splits.reduce((s, sp) => s + sp.amount, 0);
    add(expense.paidBy, total);
    for (const split of expense.splits) {
      add(split.userId, -split.amount);
    }
  }

  // Apply settlements: fromUser paid toUser, so fromUser's debt decreases
  for (const settlement of settlements) {
    add(settlement.fromUserId, settlement.amount);  // debtor balance improves
    add(settlement.toUserId, -settlement.amount);   // creditor balance decreases
  }

  return balances;
}
