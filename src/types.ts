export type TransactionType = 'income' | 'expense' | 'transfer';

export type TransactionTag = 'essential' | 'non-essential' | 'work' | 'personal';

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'savings';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  openingBalance: number;
  currency: string;
  color: string;
  isHidden: boolean;
}

export interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string;
  parentGroup: string;
}

export interface Transaction {
  id: string;
  title: string;
  type: TransactionType;
  amount: number;
  date: string;
  categoryId: string;
  walletId: string;
  toWalletId?: string;
  tag: TransactionTag;
  note: string;
  merchant?: string;
  receiptEmail?: string;
  isRecurring?: boolean;
}

export interface Budget {
  id: string;
  categoryId: string;
  month: string;
  limitAmount: number;
  alertThreshold: number;
}

export interface GoalContribution {
  id: string;
  amount: number;
  date: string;
  note: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  description: string;
  contributions: GoalContribution[];
}

export interface BillReminder {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  categoryId: string;
  walletId: string;
  isPaid: boolean;
  frequency: 'monthly' | 'quarterly' | 'once';
}

export interface FinanceSeedData {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  bills: BillReminder[];
}

export interface FinanceState extends FinanceSeedData {
  hideBalances: boolean;
}

export interface ExtraIncomeItem {
  id: string;
  name: string;
  amount: number;
  receivedThisMonth: boolean;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  isDemo?: boolean;
  age?: number;
  occupation?: string;
  estimatedSalary?: number;
  salaryReceivedThisMonth?: boolean;
  extraIncomes?: ExtraIncomeItem[];
  onboardingCompleted?: boolean;
}

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  isDemo?: boolean;
  age?: number;
  occupation?: string;
  estimatedSalary?: number;
  salaryReceivedThisMonth?: boolean;
  extraIncomes?: ExtraIncomeItem[];
  onboardingCompleted?: boolean;
}

export interface AuthSession {
  userId: string;
  loggedInAt: string;
}
