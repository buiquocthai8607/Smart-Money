import type {
  Budget,
  Category,
  Transaction,
  TransactionTag,
  TransactionType,
  Wallet,
} from './types';
import { formatCurrency } from './utils';

export function formatMoney(amount: number, hidden = false): string {
  if (hidden) {
    return '•••••••• ₫';
  }
  return formatCurrency(amount, 'VND');
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) {
    return monthKey;
  }
  return `T${Number(parts[1])}/${parts[0]}`;
}

export function computeWalletBalance(wallet: Wallet, transactions: Transaction[]): number {
  let balance = wallet.openingBalance;
  for (const tx of transactions) {
    if (tx.type === 'income' && tx.walletId === wallet.id) {
      balance += tx.amount;
    } else if (tx.type === 'expense' && tx.walletId === wallet.id) {
      balance -= tx.amount;
    } else if (tx.type === 'transfer') {
      if (tx.walletId === wallet.id) {
        balance -= tx.amount;
      }
      if (tx.toWalletId === wallet.id) {
        balance += tx.amount;
      }
    }
  }
  return balance;
}

export function computePeriodTotals(transactions: Transaction[], monthKey?: string): {
  income: number;
  expense: number;
  net: number;
  savingsRate: number | null;
} {
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (monthKey && getMonthKey(tx.date) !== monthKey) {
      continue;
    }
    if (tx.type === 'income') {
      income += tx.amount;
    } else if (tx.type === 'expense') {
      expense += tx.amount;
    }
  }

  const net = income - expense;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : null;
  return { income, expense, net, savingsRate };
}

export function computeBudgetUsage(
  budget: Budget,
  transactions: Transaction[],
): {
  spent: number;
  remaining: number;
  percent: number;
  status: 'safe' | 'warning' | 'danger';
} {
  let spent = 0;
  for (const tx of transactions) {
    if (
      tx.type === 'expense' &&
      tx.categoryId === budget.categoryId &&
      getMonthKey(tx.date) === budget.month
    ) {
      spent += tx.amount;
    }
  }
  const remaining = budget.limitAmount - spent;
  const percent =
    budget.limitAmount > 0 ? Math.round((spent / budget.limitAmount) * 100) : 0;

  let status: 'safe' | 'warning' | 'danger' = 'safe';
  if (percent >= 100) {
    status = 'danger';
  } else if (percent >= budget.alertThreshold) {
    status = 'warning';
  }

  return { spent, remaining, percent, status };
}

export interface MonthlySeriesPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
}

export function buildMonthlySeries(
  transactions: Transaction[],
  monthsCount = 6,
): MonthlySeriesPoint[] {
  const monthSet = new Set<string>();
  for (const tx of transactions) {
    monthSet.add(getMonthKey(tx.date));
  }
  const sortedMonths = Array.from(monthSet).sort().slice(-monthsCount);

  return sortedMonths.map((monthKey) => {
    const { income, expense } = computePeriodTotals(transactions, monthKey);
    return {
      monthKey,
      label: formatMonthLabel(monthKey),
      income,
      expense,
    };
  });
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  amount: number;
  percent: number;
}

export function buildExpenseBreakdown(
  transactions: Transaction[],
  categories: Category[],
  monthKey?: string,
): CategoryBreakdownItem[] {
  const totalsByCategory = new Map<string, number>();
  let totalExpense = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') {
      continue;
    }
    if (monthKey && getMonthKey(tx.date) !== monthKey) {
      continue;
    }
    totalExpense += tx.amount;
    totalsByCategory.set(
      tx.categoryId,
      (totalsByCategory.get(tx.categoryId) ?? 0) + tx.amount,
    );
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, amount] of totalsByCategory.entries()) {
    const cat = categories.find((c) => c.id === categoryId);
    items.push({
      categoryId,
      name: cat?.name ?? 'Khác',
      color: cat?.color ?? '#64748B',
      amount,
      percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}

export function suggestCategoryFromTitle(
  title: string,
  type: TransactionType,
  categories: Category[],
): string | undefined {
  if (type === 'transfer') {
    return undefined;
  }
  const lower = title.toLowerCase();
  const keywordRules: Array<{ keywords: string[]; categoryId: string }> = [
    { keywords: ['lương', 'salary', 'thưởng lương'], categoryId: 'cat-inc-salary' },
    { keywords: ['freelance', 'dự án', 'thưởng', 'hoa hồng'], categoryId: 'cat-inc-freelance' },
    { keywords: ['lãi', 'cổ tức', 'đầu tư', 'tiết kiệm'], categoryId: 'cat-inc-invest' },
    { keywords: ['cà phê', 'coffee', 'trà sữa', 'cơm', 'phở', 'bún', 'ăn', 'siêu thị', 'chợ'], categoryId: 'cat-exp-food' },
    { keywords: ['thuê', 'trọ', 'điện', 'nước', 'internet', 'wifi', 'nhà'], categoryId: 'cat-exp-housing' },
    { keywords: ['grab', 'xăng', 'xe', 'bus', 'gửi xe', 'vé tàu'], categoryId: 'cat-exp-transport' },
    { keywords: ['sách', 'khóa học', 'học phí', 'udemy', 'tài liệu'], categoryId: 'cat-exp-study' },
    { keywords: ['áo', 'quần', 'giày', 'shopee', 'lazada', 'mua sắm'], categoryId: 'cat-exp-shopping' },
    { keywords: ['thuốc', 'khám', 'bệnh viện', 'nha khoa', 'gym'], categoryId: 'cat-exp-health' },
    { keywords: ['phim', 'vé', 'game', 'netflix', 'du lịch', 'spotify'], categoryId: 'cat-exp-entertainment' },
  ];

  for (const rule of keywordRules) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      const matched = categories.find(
        (cat) => cat.id === rule.categoryId && cat.type === type,
      );
      if (matched) {
        return matched.id;
      }
    }
  }
  return undefined;
}

export function findUnusualExpenseIds(transactions: Transaction[]): Set<string> {
  const categorySums = new Map<string, { sum: number; count: number }>();
  for (const tx of transactions) {
    if (tx.type !== 'expense') {
      continue;
    }
    const existing = categorySums.get(tx.categoryId) ?? { sum: 0, count: 0 };
    existing.sum += tx.amount;
    existing.count += 1;
    categorySums.set(tx.categoryId, existing);
  }

  const unusual = new Set<string>();
  for (const tx of transactions) {
    if (tx.type !== 'expense') {
      continue;
    }
    const stats = categorySums.get(tx.categoryId);
    if (!stats || stats.count < 2) {
      continue;
    }
    const avg = stats.sum / stats.count;
    if (tx.amount >= avg * 1.8 && tx.amount >= 500000) {
      unusual.add(tx.id);
    }
  }
  return unusual;
}

export function getTypeLabel(type: TransactionType): string {
  switch (type) {
    case 'income':
      return 'Khoản thu';
    case 'expense':
      return 'Khoản chi';
    case 'transfer':
      return 'Chuyển ví';
  }
}

export function getTagLabel(tag: TransactionTag): string {
  switch (tag) {
    case 'essential':
      return 'Thiết yếu';
    case 'non-essential':
      return 'Không thiết yếu';
    case 'work':
      return 'Công việc';
    case 'personal':
      return 'Cá nhân';
  }
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  categories: Category[],
  wallets: Wallet[],
): string {
  const headers = ['Mã', 'Ngày', 'Loại', 'Tiêu đề', 'Danh mục', 'Ví', 'Số tiền (VND)', 'Nhãn', 'Ghi chú'];
  const escapeCell = (val: string): string => `"${val.replace(/"/g, '""')}"`;

  const rows = transactions.map((tx) => {
    const catName =
      tx.type === 'transfer'
        ? 'Chuyển tiền nội bộ'
        : categories.find((c) => c.id === tx.categoryId)?.name ?? 'Khác';
    const walletName = wallets.find((w) => w.id === tx.walletId)?.name ?? 'Ví';
    return [
      tx.id,
      tx.date,
      getTypeLabel(tx.type),
      tx.title,
      catName,
      walletName,
      String(tx.amount),
      getTagLabel(tx.tag),
      tx.note,
    ]
      .map(escapeCell)
      .join(',');
  });

  return `\uFEFF${[headers.map(escapeCell).join(','), ...rows].join('\n')}`;
}
