import { createContext, useContext } from 'react';
import type {
  Budget,
  Category,
  FinanceState,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types';

export interface FinanceContextValue {
  state: FinanceState;
  addTransaction: (tx: Omit<Transaction, 'id'>) => Transaction;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  addWallet: (wallet: Omit<Wallet, 'id'>) => void;
  toggleWalletHidden: (id: string) => void;
  addCategory: (category: Omit<Category, 'id'>) => void;
  upsertBudget: (budget: Omit<Budget, 'id'>) => void;
  copyPreviousMonthBudgets: (targetMonth: string, sourceMonth: string) => number;
  addGoal: (goal: Omit<SavingsGoal, 'id' | 'contributions'>) => void;
  contributeGoal: (goalId: string, amount: number, note: string) => void;
  toggleBillPaid: (billId: string) => void;
  toggleHideBalances: () => void;
  resetDemoData: () => void;
  clearPersonalData: () => void;
}

export const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
