import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import seedJson from '../data/data.json';
import type {
  Budget,
  Category,
  FinanceSeedData,
  FinanceState,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types';
import { FinanceContext, type FinanceContextValue } from './financeContextDef';

const STORAGE_KEY = 'smart_money_6651071068_v1';

const seedData = seedJson as FinanceSeedData;

function getInitialState(): FinanceState {
  const fallback: FinanceState = {
    wallets: seedData.wallets,
    categories: seedData.categories,
    transactions: seedData.transactions,
    budgets: seedData.budgets,
    goals: seedData.goals,
    bills: seedData.bills,
    hideBalances: false,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'transactions' in parsed &&
      'wallets' in parsed &&
      'categories' in parsed &&
      'budgets' in parsed &&
      'goals' in parsed &&
      'bills' in parsed
    ) {
      const candidate = parsed as Partial<FinanceState>;
      if (
        Array.isArray(candidate.transactions) &&
        Array.isArray(candidate.wallets) &&
        Array.isArray(candidate.categories) &&
        Array.isArray(candidate.budgets) &&
        Array.isArray(candidate.goals) &&
        Array.isArray(candidate.bills)
      ) {
        return {
          wallets: candidate.wallets,
          categories: candidate.categories,
          transactions: candidate.transactions,
          budgets: candidate.budgets,
          goals: candidate.goals,
          bills: candidate.bills,
          hideBalances: Boolean(candidate.hideBalances),
        };
      }
    }
    return fallback;
  } catch {
    return fallback;
  }
}

type FinanceAction =
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'UPDATE_TRANSACTION'; payload: Transaction }
  | { type: 'DELETE_TRANSACTION'; payload: string }
  | { type: 'ADD_WALLET'; payload: Wallet }
  | { type: 'TOGGLE_WALLET_HIDDEN'; payload: string }
  | { type: 'ADD_CATEGORY'; payload: Category }
  | { type: 'UPSERT_BUDGET'; payload: Budget }
  | { type: 'ADD_BUDGETS'; payload: Budget[] }
  | { type: 'ADD_GOAL'; payload: SavingsGoal }
  | { type: 'CONTRIBUTE_GOAL'; payload: { goalId: string; amount: number; note: string; date: string } }
  | { type: 'TOGGLE_BILL_PAID'; payload: string }
  | { type: 'TOGGLE_HIDE_BALANCES' }
  | { type: 'RESET_DEMO_DATA' };

function financeReducer(state: FinanceState, action: FinanceAction): FinanceState {
  switch (action.type) {
    case 'ADD_TRANSACTION':
      return {
        ...state,
        transactions: [action.payload, ...state.transactions],
      };
    case 'UPDATE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.map((tx) =>
          tx.id === action.payload.id ? action.payload : tx,
        ),
      };
    case 'DELETE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.filter((tx) => tx.id !== action.payload),
      };
    case 'ADD_WALLET':
      return {
        ...state,
        wallets: [...state.wallets, action.payload],
      };
    case 'TOGGLE_WALLET_HIDDEN':
      return {
        ...state,
        wallets: state.wallets.map((w) =>
          w.id === action.payload ? { ...w, isHidden: !w.isHidden } : w,
        ),
      };
    case 'ADD_CATEGORY':
      return {
        ...state,
        categories: [...state.categories, action.payload],
      };
    case 'UPSERT_BUDGET': {
      const exists = state.budgets.some(
        (b) =>
          b.categoryId === action.payload.categoryId &&
          b.month === action.payload.month,
      );
      if (exists) {
        return {
          ...state,
          budgets: state.budgets.map((b) =>
            b.categoryId === action.payload.categoryId &&
            b.month === action.payload.month
              ? {
                  ...b,
                  limitAmount: action.payload.limitAmount,
                  alertThreshold: action.payload.alertThreshold,
                }
              : b,
          ),
        };
      }
      return {
        ...state,
        budgets: [...state.budgets, action.payload],
      };
    }
    case 'ADD_BUDGETS':
      return {
        ...state,
        budgets: [...state.budgets, ...action.payload],
      };
    case 'ADD_GOAL':
      return {
        ...state,
        goals: [...state.goals, action.payload],
      };
    case 'CONTRIBUTE_GOAL':
      return {
        ...state,
        goals: state.goals.map((g) => {
          if (g.id !== action.payload.goalId) {
            return g;
          }
          const contribution = {
            id: `gc-${Date.now()}`,
            amount: action.payload.amount,
            date: action.payload.date,
            note: action.payload.note,
          };
          return {
            ...g,
            currentAmount: g.currentAmount + action.payload.amount,
            contributions: [contribution, ...g.contributions],
          };
        }),
      };
    case 'TOGGLE_BILL_PAID':
      return {
        ...state,
        bills: state.bills.map((b) =>
          b.id === action.payload ? { ...b, isPaid: !b.isPaid } : b,
        ),
      };
    case 'TOGGLE_HIDE_BALANCES':
      return {
        ...state,
        hideBalances: !state.hideBalances,
      };
    case 'RESET_DEMO_DATA':
      return {
        wallets: seedData.wallets,
        categories: seedData.categories,
        transactions: seedData.transactions,
        budgets: seedData.budgets,
        goals: seedData.goals,
        bills: seedData.bills,
        hideBalances: false,
      };
  }
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(financeReducer, undefined, getInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [state]);

  const addTransaction = useCallback((tx: Omit<Transaction, 'id'>): Transaction => {
    const created: Transaction = {
      ...tx,
      id: `tx-${Date.now()}`,
    };
    dispatch({ type: 'ADD_TRANSACTION', payload: created });
    return created;
  }, []);

  const updateTransaction = useCallback((tx: Transaction): void => {
    dispatch({ type: 'UPDATE_TRANSACTION', payload: tx });
  }, []);

  const deleteTransaction = useCallback((id: string): void => {
    dispatch({ type: 'DELETE_TRANSACTION', payload: id });
  }, []);

  const addWallet = useCallback((wallet: Omit<Wallet, 'id'>): void => {
    dispatch({
      type: 'ADD_WALLET',
      payload: { ...wallet, id: `wallet-${Date.now()}` },
    });
  }, []);

  const toggleWalletHidden = useCallback((id: string): void => {
    dispatch({ type: 'TOGGLE_WALLET_HIDDEN', payload: id });
  }, []);

  const addCategory = useCallback((category: Omit<Category, 'id'>): void => {
    dispatch({
      type: 'ADD_CATEGORY',
      payload: { ...category, id: `cat-${Date.now()}` },
    });
  }, []);

  const upsertBudget = useCallback((budget: Omit<Budget, 'id'>): void => {
    dispatch({
      type: 'UPSERT_BUDGET',
      payload: { ...budget, id: `bud-${Date.now()}` },
    });
  }, []);

  const copyPreviousMonthBudgets = useCallback(
    (targetMonth: string, sourceMonth: string): number => {
      const existingCategoryIds = new Set(
        state.budgets
          .filter((b) => b.month === targetMonth)
          .map((b) => b.categoryId),
      );
      const toAdd: Budget[] = state.budgets
        .filter(
          (b) => b.month === sourceMonth && !existingCategoryIds.has(b.categoryId),
        )
        .map((b, idx) => ({
          id: `bud-${Date.now()}-${idx}`,
          categoryId: b.categoryId,
          month: targetMonth,
          limitAmount: b.limitAmount,
          alertThreshold: b.alertThreshold,
        }));

      if (toAdd.length > 0) {
        dispatch({ type: 'ADD_BUDGETS', payload: toAdd });
      }
      return toAdd.length;
    },
    [state.budgets],
  );

  const addGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id' | 'contributions'>): void => {
      const initialContributions =
        goal.currentAmount > 0
          ? [
              {
                id: `gc-${Date.now()}`,
                amount: goal.currentAmount,
                date: new Date().toISOString().slice(0, 10),
                note: 'Số tiền khởi tạo ban đầu',
              },
            ]
          : [];
      dispatch({
        type: 'ADD_GOAL',
        payload: {
          ...goal,
          id: `goal-${Date.now()}`,
          contributions: initialContributions,
        },
      });
    },
    [],
  );

  const contributeGoal = useCallback(
    (goalId: string, amount: number, note: string): void => {
      dispatch({
        type: 'CONTRIBUTE_GOAL',
        payload: {
          goalId,
          amount,
          note,
          date: new Date().toISOString().slice(0, 10),
        },
      });
    },
    [],
  );

  const toggleBillPaid = useCallback((billId: string): void => {
    dispatch({ type: 'TOGGLE_BILL_PAID', payload: billId });
  }, []);

  const toggleHideBalances = useCallback((): void => {
    dispatch({ type: 'TOGGLE_HIDE_BALANCES' });
  }, []);

  const resetDemoData = useCallback((): void => {
    dispatch({ type: 'RESET_DEMO_DATA' });
  }, []);

  const value = useMemo<FinanceContextValue>(
    () => ({
      state,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addWallet,
      toggleWalletHidden,
      addCategory,
      upsertBudget,
      copyPreviousMonthBudgets,
      addGoal,
      contributeGoal,
      toggleBillPaid,
      toggleHideBalances,
      resetDemoData,
    }),
    [
      state,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addWallet,
      toggleWalletHidden,
      addCategory,
      upsertBudget,
      copyPreviousMonthBudgets,
      addGoal,
      contributeGoal,
      toggleBillPaid,
      toggleHideBalances,
      resetDemoData,
    ],
  );

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}
