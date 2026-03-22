# SplitTab Architecture

This document outlines the technical architecture, design decisions, and tradeoff reasoning for the SplitTab application.

## 1. Data Model
### Storage Solution: SQLite
We use `react-native-sqlite-storage` (SQLite) as the primary data store.
- **Why SQLite over MMKV/WatermelonDB?**
    - **Relational Integrity**: SplitTab requires complex relations (Groups -> Expenses -> Splits). SQLite provides foreign key constraints and ACID compliance.
    - **Query Flexibility**: Calculating balances and filtering expenses by date/category is efficient with SQL. MMKV is a key-value store and would require manual relationship management and slow filtering.
    - **Offline-First**: SQLite is natively supported on mobile and provides reliable local persistence without the overhead of WatermelonDB's complex synchronization layer.

### Schema Overview
The schema consists of:
- `users`: User profiles with preferred currency.
- `groups` & `group_members`: Basic group structure.
- `expenses`: Core expense data including `historicalExchangeRate`.
- `expense_splits`: How each expense is divided among members.
- `settlements`: Record of payments made to settle debts.
- `cached_exchange_rates`: Local cache for currency conversion.

---

## 2. Settlement Algorithm
### Greedy Debt Simplification
The algorithm (in `src/algorithms/debtSimplification.ts`) minimizes the number of transactions using a greedy two-pointer approach.

#### Step-by-Step Example (4 members, circular debt):
1. **Scenario**: A owes B $10, B owes C $10, C owes D $10, D owes A $10.
2. **Compute Net Positions**:
    - A: -10 (owes B) + 10 (owed by D) = **0**
    - B: +10 (owed by A) - 10 (owes C) = **0**
    - C: +10 (owed by B) - 10 (owes D) = **0**
    - D: +10 (owed by C) - 10 (owes A) = **0**
3. **Execution**: The algorithm identifies "creditors" (net > 0) and "debtors" (net < 0). Since all net balances are 0, no transactions are generated.
4. **Time Complexity**: **$O(N \log N)$**, where $N$ is the number of members. Sorting the creditors and debtors takes $O(N \log N)$, and the subsequent two-pointer pass takes $O(N)$.

---

## 3. Balance Consistency
### Reactive Recomputation
Balances are **not** stored as static values in the database. Instead:
- They are calculated in the `BalancesStore` (Zustand) via `computeNetBalances`.
- The `BalancesScreen` uses a `useEffect` that monitors the `expenses` array from `useExpensesStore`.
- Whenever an expense is added, edited, or deleted, the `expenses` array updates, triggering the `useEffect` to re-fetch raw splits and recompute the simplified transactions.
- **Guarantee**: This ensures the screen is never stale because it reacts directly to the global state of expenses.

---

## 4. Split Validation
### Logic Location
Split validation primarily lives in the UI layer (`AddExpenseScreen.tsx`) and the calculation algorithm (`splitCalculator.ts`).
- **UI Validation**: Before saving, the UI checks that "Exact" splits sum to the total amount and "Percentage" splits sum to exactly 100%.
- **Architectural Safeguard**: `calculateSplits` is designed to absorb floating-point rounding errors. For `equal` and `percentage` splits, the last member in the list is assigned `total - assigned_so_far`, ensuring the split sum always matches the expense total.
- **Bypass risk**: If validation is bypassed (e.g., direct DB modification), the system may show inconsistent data. However, the `computeNetBalances` logic always sums the actual splits stored, maintaining internal consistency even if the split sum doesn't match the expense total.

---

## 5. Currency Architecture
### Offline Conversion Flow
When a user adds an expense in **USD** with a display currency of **INR** while **offline**:
1. **Rate Lookup**: `getConversionRate` first checks the `cached_exchange_rates` table in SQLite.
2. **Offline Fallback**: Since the network is unavailable, it falls back to the most recent cached rate (even if > 24h old). If no cache exists, it defaults to 1.
3. **Storage**: The expense is saved with the original amount (`USD`) and the `historicalExchangeRate` used at that moment.
4. **Display**: Balances are always computed and displayed in the group's base currency using these historical rates, ensuring that future rate fluctuations don't retroactively change past debts.

---

## 6. Location Search
### Implementation: Debounce & Cancellation
Implemented in `src/api/location.service.ts` using `axios`:
1. **Keystroke**: User types in the location field.
2. **Debounce**: A 400ms timer starts (`setTimeout`). Previous timers are cleared via `clearTimeout`.
3. **Cancellation**: If a previous request is still in-flight, it is immediately aborted using `axios.CancelToken.cancel()`.
4. **Request**: After 400ms of inactivity, the Nominatim API is called.
5. **Flow**: Keystroke -> `searchLocations` -> `cancelToken` -> `setTimeout` -> `Network Request` -> `Display Results`.

---

## 7. Extensibility: Recurring Expenses
To support "recurring expenses" (e.g., monthly rent):
- **Data Model**: Add a `recurring_expense_templates` table to store description, base amount, and frequency (e.g., `CRON` or `MONTHLY`).
- **State Management**: Implement a startup check or background task that compares `last_generated_at` with the current date and creates new `Expense` entries automatically.
- **UI**: Add a "Recurring Expenses" tab in Group Settings to manage templates.
- **What stays the same?**: The core `expenses` table, `splitCalculator`, and `simplifyDebts` algorithm require zero changes; they simply process the generated expenses as if they were manual entries.
