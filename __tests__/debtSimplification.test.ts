/**
 * Unit tests for debtSimplification algorithm
 *
 * Run with: npx jest --testPathPattern="debtSimplification" --verbose
 */

import {simplifyDebts, computeNetBalances} from '../src/algorithms/debtSimplification';
import {DebtTransaction} from '../src/types/models';

const EPSILON = 0.001;

function totalTransactionAmount(txs: DebtTransaction[]): number {
  return txs.reduce((s, t) => s + t.amount, 0);
}

describe('simplifyDebts', () => {
  test('simple two-party debt: A owes B', () => {
    const balances = {A: 100, B: -100}; // B is owed 100 by A
    const txs = simplifyDebts(balances, 'INR');
    expect(txs).toHaveLength(1);
    expect(txs[0].from).toBe('B');
    expect(txs[0].to).toBe('A');
    expect(Math.abs(txs[0].amount - 100)).toBeLessThan(EPSILON);
  });

  test('circular debt A→B→C→A resolves to net 0 transactions', () => {
    // A paid 300 for B, B paid 300 for C, C paid 300 for A – all even
    const expenses = [
      {paidBy: 'A', splits: [{userId: 'A', amount: 0}, {userId: 'B', amount: 300}]},
      {paidBy: 'B', splits: [{userId: 'B', amount: 0}, {userId: 'C', amount: 300}]},
      {paidBy: 'C', splits: [{userId: 'C', amount: 0}, {userId: 'A', amount: 300}]},
    ];
    const netMap = computeNetBalances(expenses, []);
    const txs = simplifyDebts(netMap, 'INR');
    // All nets cancel out – no transactions needed
    const total = totalTransactionAmount(txs);
    expect(total).toBeLessThan(EPSILON);
  });

  test('multiple creditors and debtors – minimises transactions', () => {
    // A is owed 300, B is owed 200; C owes 200, D owes 300
    const balances = {A: 300, B: 200, C: -200, D: -300};
    const txs = simplifyDebts(balances, 'INR');

    // Total flow should equal total owed = 500
    const totalFlow = totalTransactionAmount(txs);
    expect(Math.abs(totalFlow - 500)).toBeLessThan(EPSILON);

    // Should resolve in ≤ n-1 transactions (optimal greedy result)
    expect(txs.length).toBeLessThanOrEqual(3);

    // All transactions should be positive
    txs.forEach(t => expect(t.amount).toBeGreaterThan(0));
  });

  test('already settled group produces no transactions', () => {
    const balances = {A: 0, B: 0, C: 0};
    const txs = simplifyDebts(balances, 'USD');
    expect(txs).toHaveLength(0);
  });

  test('computeNetBalances: equal split expense', () => {
    // A pays 300, split equally among A, B, C (100 each)
    const expenses = [
      {
        paidBy: 'A',
        splits: [
          {userId: 'A', amount: 100},
          {userId: 'B', amount: 100},
          {userId: 'C', amount: 100},
        ],
      },
    ];
    const net = computeNetBalances(expenses, []);
    // A is owed 200 (paid 300, owes 100)
    expect(Math.abs(net.A - 200)).toBeLessThan(EPSILON);
    // B owes 100
    expect(Math.abs(net.B + 100)).toBeLessThan(EPSILON);
    // C owes 100
    expect(Math.abs(net.C + 100)).toBeLessThan(EPSILON);
  });

  test('settlement reduces debt correctly', () => {
    const expenses = [
      {
        paidBy: 'A',
        splits: [{userId: 'A', amount: 50}, {userId: 'B', amount: 50}],
      },
    ];
    // B has partially settled 30
    const settlements = [{fromUserId: 'B', toUserId: 'A', amount: 30}];
    const net = computeNetBalances(expenses, settlements);
    // A is owed 50 originally, received 30 → still owed 20
    expect(Math.abs(net.A - 20)).toBeLessThan(EPSILON);
    // B owes 50 originally, paid 30 → still owes 20
    expect(Math.abs(net.B + 20)).toBeLessThan(EPSILON);
  });
});
