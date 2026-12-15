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

export interface CoachFeedbackItem {
  kind: 'praise' | 'advice';
  title: string;
  detail: string;
}

export interface MonthlyCoachSummary {
  monthKey: string;
  badgeLabel: string;
  badgeTone: 'excellent' | 'balanced' | 'warning' | 'danger';
  items: CoachFeedbackItem[];
}

export function formatVietnameseFullDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
    return isoDate;
  }
  const dateObj = new Date(year, month - 1, day);
  const weekdayNames = [
    'Chủ Nhật',
    'Thứ Hai',
    'Thứ Ba',
    'Thứ Tư',
    'Thứ Năm',
    'Thứ Sáu',
    'Thứ Bảy',
  ];
  const weekday = weekdayNames[dateObj.getDay()] ?? '';
  return `${weekday}, ${day} Tháng ${month}, ${year}`;
}

function getPreviousMonthKey(monthKey: string): string {
  const parts = monthKey.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (Number.isNaN(year) || Number.isNaN(month)) {
    return monthKey;
  }
  const prev = new Date(year, month - 2, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
}

export function buildMonthlyCoachSummary(
  transactions: Transaction[],
  categories: Category[],
  budgets: Budget[],
  monthKey: string,
  hideBalances: boolean,
): MonthlyCoachSummary {
  const current = computePeriodTotals(transactions, monthKey);
  const prevKey = getPreviousMonthKey(monthKey);
  const previous = computePeriodTotals(transactions, prevKey);
  const breakdown = buildExpenseBreakdown(transactions, categories, monthKey);
  const items: CoachFeedbackItem[] = [];

  if (current.income === 0 && current.expense === 0) {
    return {
      monthKey,
      badgeLabel: 'Chưa có dữ liệu',
      badgeTone: 'balanced',
      items: [
        {
          kind: 'advice',
          title: `Bắt đầu ghi chép cho ${formatMonthLabel(monthKey)}`,
          detail:
            'Hãy thêm khoản thu nhập hoặc chi tiêu đầu tiên để hệ thống phân tích và đưa ra gợi ý tiết kiệm phù hợp.',
        },
      ],
    };
  }

  // Khen ngợi khi thu nhập tăng so với tháng trước
  if (previous.income > 0 && current.income > previous.income) {
    const incGrowth = Math.round(
      ((current.income - previous.income) / previous.income) * 100,
    );
    if (incGrowth >= 5) {
      items.push({
        kind: 'praise',
        title: `Thu nhập tăng +${incGrowth}% so với ${formatMonthLabel(prevKey)}`,
        detail: `Tuyệt vời! Tổng thu ${formatMonthLabel(monthKey)} đạt ${formatMoney(current.income, hideBalances)}. Bạn có thể trích thêm 10–20% phần tăng thêm này vào quỹ tiết kiệm.`,
      });
    }
  } else if (current.income >= 12000000 && current.net > 0) {
    items.push({
      kind: 'praise',
      title: `Duy trì nguồn thu ổn định trong ${formatMonthLabel(monthKey)}`,
      detail: `Tổng thu nhập đạt ${formatMoney(current.income, hideBalances)}, giúp dòng tiền luôn chủ động.`,
    });
  }

  // Khen ngợi tỷ lệ tiết kiệm tốt
  if (current.savingsRate !== null && current.savingsRate >= 25) {
    items.push({
      kind: 'praise',
      title: `Kỷ luật tiết kiệm xuất sắc (${current.savingsRate}% thu nhập)`,
      detail: `Bạn đã giữ lại được ${formatMoney(current.net, hideBalances)} trong ${formatMonthLabel(monthKey)}. Đây là mức tích lũy rất an toàn.`,
    });
  }

  // Khen ngợi khi giảm chi so với tháng trước
  if (previous.expense > 0 && current.expense < previous.expense) {
    const expDrop = Math.round(
      ((previous.expense - current.expense) / previous.expense) * 100,
    );
    if (expDrop >= 10) {
      items.push({
        kind: 'praise',
        title: `Chi tiêu giảm ${expDrop}% so với tháng trước`,
        detail: `Bạn đã kiểm soát chi tiêu rất tốt, tiết kiệm hơn ${formatMoney(previous.expense - current.expense, hideBalances)} so với ${formatMonthLabel(prevKey)}.`,
      });
    }
  }

  // Lời khuyên khi chi vượt thu
  if (current.net < 0) {
    items.push({
      kind: 'advice',
      title: `Chi tiêu đang vượt thu nhập ${formatMoney(Math.abs(current.net), hideBalances)}`,
      detail:
        'Lời khuyên: Tạm dừng các khoản mua sắm không thiết yếu trong phần còn lại của tháng và rà soát lại hóa đơn định kỳ.',
    });
  } else if (previous.expense > 0 && current.expense > previous.expense * 1.15) {
    const expIncrease = Math.round(
      ((current.expense - previous.expense) / previous.expense) * 100,
    );
    items.push({
      kind: 'advice',
      title: `Chi tiêu tăng +${expIncrease}% so với ${formatMonthLabel(prevKey)}`,
      detail: `Tổng chi đã lên tới ${formatMoney(current.expense, hideBalances)}. Hãy chú ý các khoản chi phát sinh lớn để giữ cân đối cuối tháng.`,
    });
  }

  // Lời khuyên theo danh mục chi lớn nhất hoặc vượt ngân sách
  const monthBudgets = budgets.filter((b) => b.month === monthKey);
  const overBudget = monthBudgets.find(
    (b) => computeBudgetUsage(b, transactions).status !== 'safe',
  );
  if (overBudget) {
    const cat = categories.find((c) => c.id === overBudget.categoryId);
    const usage = computeBudgetUsage(overBudget, transactions);
    items.push({
      kind: 'advice',
      title: `Ngân sách "${cat?.name ?? 'Danh mục'}" đã chạm ${usage.percent}%`,
      detail: `Đã chi ${formatMoney(usage.spent, hideBalances)} / ${formatMoney(overBudget.limitAmount, hideBalances)}. Gợi ý: chia nhỏ phần còn lại theo từng tuần để không vượt hạn mức.`,
    });
  } else if (breakdown[0] && breakdown[0].percent >= 45) {
    items.push({
      kind: 'advice',
      title: `"${breakdown[0].name}" chiếm ${breakdown[0].percent}% tổng chi`,
      detail: `Nhóm này đang tiêu tốn ${formatMoney(breakdown[0].amount, hideBalances)}. Bạn có thể đặt hạn mức ngân sách riêng cho nhóm này để theo dõi sát hơn.`,
    });
  }

  if (items.length === 0) {
    items.push({
      kind: 'praise',
      title: `Tài chính ${formatMonthLabel(monthKey)} đang ở trạng thái cân bằng`,
      detail: `Thu ${formatMoney(current.income, hideBalances)} và chi ${formatMoney(current.expense, hideBalances)} đang nằm trong vùng kiểm soát tốt.`,
    });
  }

  let badgeLabel = 'Cân bằng tốt';
  let badgeTone: MonthlyCoachSummary['badgeTone'] = 'balanced';
  if (current.net < 0) {
    badgeLabel = 'Cảnh báo vượt chi';
    badgeTone = 'danger';
  } else if (overBudget || (current.savingsRate !== null && current.savingsRate < 10)) {
    badgeLabel = 'Cần lưu ý chi tiêu';
    badgeTone = 'warning';
  } else if (current.savingsRate !== null && current.savingsRate >= 25) {
    badgeLabel = 'Tích lũy xuất sắc';
    badgeTone = 'excellent';
  }

  return {
    monthKey,
    badgeLabel,
    badgeTone,
    items,
  };
}
