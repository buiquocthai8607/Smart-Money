import seedJson from './data/data.json';
import type {
  Budget,
  ExtraIncomeItem,
  FinanceSeedData,
  FinanceState,
  Transaction,
  UserAccount,
} from './types';

export const USERS_STORAGE_KEY = 'smart_money_users_v1';
export const SESSION_STORAGE_KEY = 'smart_money_session_v1';
export const DEMO_USER_ID = 'user-demo-6651071068';
export const DEMO_EMAIL = 'demo@smartmoney.vn';
export const DEMO_PASSWORD_DEFAULT = 'Demo@123';

const seedData = seedJson as FinanceSeedData;

export function getUserDataStorageKey(userId: string): string {
  return `smart_money_user_data_${userId}_v1`;
}

function fallbackHash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return `fb-${(hash >>> 0).toString(16)}`;
}

export async function hashPassword(password: string): Promise<string> {
  const salted = `smart-money-salt-6651071068:${password}`;
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(salted);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      const bytes = Array.from(new Uint8Array(digest));
      return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below if SubtleCrypto is unavailable
  }
  return fallbackHash(salted);
}

export function createEmptyUserFinanceState(): FinanceState {
  return {
    wallets: [
      {
        id: `wallet-cash-${Date.now()}`,
        name: 'Ví tiền mặt',
        type: 'cash',
        openingBalance: 0,
        currency: 'VND',
        color: '#059669',
        isHidden: false,
      },
      {
        id: `wallet-bank-${Date.now() + 1}`,
        name: 'Tài khoản ngân hàng',
        type: 'bank',
        openingBalance: 0,
        currency: 'VND',
        color: '#0284C7',
        isHidden: false,
      },
      {
        id: `wallet-ewallet-${Date.now() + 2}`,
        name: 'Ví điện tử',
        type: 'ewallet',
        openingBalance: 0,
        currency: 'VND',
        color: '#DB2777',
        isHidden: false,
      },
    ],
    categories: seedData.categories,
    transactions: [],
    budgets: [],
    goals: [],
    bills: [],
    hideBalances: false,
  };
}

export function createSampleUserFinanceState(): FinanceState {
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

export function buildDemoUserRecord(passwordHash: string): UserAccount {
  return {
    id: DEMO_USER_ID,
    fullName: 'Minh Anh',
    email: DEMO_EMAIL,
    passwordHash,
    createdAt: '2026-12-01',
    isDemo: true,
    age: 22,
    occupation: 'Sinh viên / Lập trình viên',
    estimatedSalary: 14500000,
    salaryReceivedThisMonth: true,
    extraIncomes: [
      {
        id: 'extra-demo-1',
        name: 'Freelance cuối tuần',
        amount: 3500000,
        receivedThisMonth: true,
      },
    ],
    onboardingCompleted: true,
  };
}

export interface OnboardingSetupInput {
  estimatedSalary: number;
  salaryReceivedThisMonth: boolean;
  extraIncomes: ExtraIncomeItem[];
}

export function createOnboardedFinanceState(
  existingState: FinanceState | null,
  setup: OnboardingSetupInput,
): FinanceState {
  const base = existingState ?? createEmptyUserFinanceState();
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonth = todayIso.slice(0, 7);
  const monthNumber = Number(todayIso.slice(5, 7));

  const bankWalletId =
    base.wallets.find((w) => w.type === 'bank')?.id ??
    base.wallets[0]?.id ??
    'wallet-bank';
  const ewalletId =
    base.wallets.find((w) => w.type === 'ewallet')?.id ?? bankWalletId;

  const starterTransactions: Transaction[] = [...base.transactions];

  if (setup.salaryReceivedThisMonth && setup.estimatedSalary > 0) {
    starterTransactions.unshift({
      id: `tx-salary-${Date.now()}`,
      title: `Lương chính tháng ${monthNumber}`,
      type: 'income',
      amount: Math.round(setup.estimatedSalary),
      date: todayIso,
      categoryId: 'cat-inc-salary',
      walletId: bankWalletId,
      tag: 'work',
      note: 'Tự động ghi nhận từ thiết lập thu nhập hàng tháng',
      isRecurring: true,
    });
  }

  setup.extraIncomes.forEach((extra, index) => {
    if (extra.receivedThisMonth && extra.amount > 0) {
      starterTransactions.unshift({
        id: `tx-extra-${Date.now()}-${index}`,
        title: extra.name.trim() || `Thu nhập phụ #${index + 1}`,
        type: 'income',
        amount: Math.round(extra.amount),
        date: todayIso,
        categoryId: 'cat-inc-freelance',
        walletId: ewalletId,
        tag: 'work',
        note: 'Khoản thu nhập phụ đã nhận trong tháng',
      });
    }
  });

  const totalExpectedIncome =
    setup.estimatedSalary +
    setup.extraIncomes.reduce((sum, item) => sum + item.amount, 0);

  const starterBudgets: Budget[] = [...base.budgets];
  if (totalExpectedIncome > 0 && starterBudgets.length === 0) {
    const budgetTemplates: Array<{ categoryId: string; ratio: number }> = [
      { categoryId: 'cat-exp-food', ratio: 0.25 },
      { categoryId: 'cat-exp-housing', ratio: 0.25 },
      { categoryId: 'cat-exp-transport', ratio: 0.1 },
      { categoryId: 'cat-exp-shopping', ratio: 0.15 },
    ];
    budgetTemplates.forEach((tpl, idx) => {
      const limit = Math.max(
        200000,
        Math.round((totalExpectedIncome * tpl.ratio) / 50000) * 50000,
      );
      starterBudgets.push({
        id: `bud-init-${Date.now()}-${idx}`,
        categoryId: tpl.categoryId,
        month: currentMonth,
        limitAmount: limit,
        alertThreshold: 80,
      });
    });
  }

  return {
    ...base,
    transactions: starterTransactions,
    budgets: starterBudgets,
  };
}

export function loadFinanceStateForUser(userId: string): FinanceState {
  const fallback =
    userId === DEMO_USER_ID
      ? createSampleUserFinanceState()
      : createEmptyUserFinanceState();

  try {
    const raw = window.localStorage.getItem(getUserDataStorageKey(userId));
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

export function saveFinanceStateForUser(userId: string, state: FinanceState): void {
  try {
    window.localStorage.setItem(
      getUserDataStorageKey(userId),
      JSON.stringify(state),
    );
  } catch {
    // Ignore storage quota errors
  }
}
