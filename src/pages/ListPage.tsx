import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { SpendingCharts } from '../components/SpendingCharts';
import { TransactionCard } from '../components/TransactionCard';
import { useFinance } from '../context/financeContextDef';
import {
  buildExpenseBreakdown,
  buildMonthlySeries,
  computeBudgetUsage,
  computePeriodTotals,
  computeWalletBalance,
  findUnusualExpenseIds,
  formatMoney,
  formatMonthLabel,
  getMonthKey,
} from '../financeHelpers';
import type { TransactionType } from '../types';
import { debounce } from '../utils';

interface ListPageProps {
  onOpenNewTransaction: () => void;
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export function ListPage({ onOpenNewTransaction }: ListPageProps) {
  const { state } = useFinance();

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const tx of state.transactions) {
      months.add(getMonthKey(tx.date));
    }
    return Array.from(months).sort().reverse();
  }, [state.transactions]);

  const latestMonth = availableMonths[0] ?? '2026-12';

  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [walletFilter, setWalletFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(6);

  const debouncedSetQuery = useMemo(
    () =>
      debounce((val: string) => {
        setDebouncedQuery(val);
        setCurrentPage(1);
      }, 300),
    [],
  );

  useEffect(() => {
    debouncedSetQuery(searchInput);
  }, [searchInput, debouncedSetQuery]);

  const totalBalance = useMemo(
    () =>
      state.wallets.reduce(
        (sum, wallet) => sum + computeWalletBalance(wallet, state.transactions),
        0,
      ),
    [state.wallets, state.transactions],
  );

  const summaryMonth = selectedMonth === 'all' ? undefined : selectedMonth;
  const periodTotals = useMemo(
    () => computePeriodTotals(state.transactions, summaryMonth),
    [state.transactions, summaryMonth],
  );

  const monthlySeries = useMemo(
    () => buildMonthlySeries(state.transactions, 6),
    [state.transactions],
  );

  const expenseBreakdown = useMemo(
    () => buildExpenseBreakdown(state.transactions, state.categories, summaryMonth),
    [state.transactions, state.categories, summaryMonth],
  );

  const unusualIds = useMemo(
    () => findUnusualExpenseIds(state.transactions),
    [state.transactions],
  );

  const budgetAlerts = useMemo(() => {
    return state.budgets
      .filter((b) => b.month === latestMonth)
      .map((b) => {
        const usage = computeBudgetUsage(b, state.transactions);
        const category = state.categories.find((c) => c.id === b.categoryId);
        return { budget: b, usage, category };
      })
      .filter((item) => item.usage.status !== 'safe');
  }, [state.budgets, state.transactions, state.categories, latestMonth]);

  const unpaidBillsCount = useMemo(
    () => state.bills.filter((b) => !b.isPaid).length,
    [state.bills],
  );

  const filteredTransactions = useMemo(() => {
    const query = debouncedQuery.trim().toLowerCase();

    const filtered = state.transactions.filter((tx) => {
      if (selectedMonth !== 'all' && getMonthKey(tx.date) !== selectedMonth) {
        return false;
      }
      if (typeFilter !== 'all' && tx.type !== typeFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) {
        return false;
      }
      if (
        walletFilter !== 'all' &&
        tx.walletId !== walletFilter &&
        tx.toWalletId !== walletFilter
      ) {
        return false;
      }
      if (query) {
        const haystack = `${tx.title} ${tx.note} ${tx.merchant ?? ''}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return b.date.localeCompare(a.date);
        case 'date-asc':
          return a.date.localeCompare(b.date);
        case 'amount-desc':
          return b.amount - a.amount;
        case 'amount-asc':
          return a.amount - b.amount;
      }
    });
  }, [
    state.transactions,
    selectedMonth,
    typeFilter,
    categoryFilter,
    walletFilter,
    debouncedQuery,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedTransactions = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, safePage, pageSize]);

  const resetFilters = (): void => {
    setSelectedMonth('all');
    setSearchInput('');
    setDebouncedQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setWalletFilter('all');
    setSortBy('date-desc');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      <section aria-label="Tổng quan tài chính cá nhân">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Tổng quan thu chi cá nhân
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Theo dõi dòng tiền, ngân sách và phân tích chi tiêu theo thời gian thực
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="overview-month" className="text-xs font-semibold text-slate-700">
              Kỳ thống kê:
            </label>
            <select
              id="overview-month"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="all">Tất cả các tháng</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-brand-200 bg-brand-700 p-5 text-white shadow-sm">
            <p className="text-xs font-medium text-brand-100">Tổng số dư hiện tại</p>
            <p className="mt-2 text-2xl font-extrabold">
              {formatMoney(totalBalance, state.hideBalances)}
            </p>
            <p className="mt-2 text-xs text-brand-100">
              Trên {state.wallets.filter((w) => !w.isHidden).length} ví đang hoạt động
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-600">Tổng thu nhập</p>
            <p className="mt-2 text-2xl font-extrabold text-brand-700">
              +{formatMoney(periodTotals.income, state.hideBalances)}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {summaryMonth ? formatMonthLabel(summaryMonth) : 'Toàn bộ dữ liệu'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-600">Tổng chi tiêu</p>
            <p className="mt-2 text-2xl font-extrabold text-rose-700">
              -{formatMoney(periodTotals.expense, state.hideBalances)}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Không tính chuyển tiền nội bộ giữa ví
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-600">Dòng tiền ròng</p>
            <p
              className={`mt-2 text-2xl font-extrabold ${
                periodTotals.net >= 0 ? 'text-brand-700' : 'text-rose-700'
              }`}
            >
              {periodTotals.net >= 0 ? '+' : ''}
              {formatMoney(periodTotals.net, state.hideBalances)}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {periodTotals.savingsRate !== null
                ? `Tỷ lệ tiết kiệm: ${periodTotals.savingsRate}%`
                : 'Chưa có thu nhập trong kỳ'}
            </p>
          </div>
        </div>
      </section>

      {(budgetAlerts.length > 0 || unpaidBillsCount > 0) && (
        <section
          aria-label="Cảnh báo ngân sách và hóa đơn"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1 text-sm text-amber-950">
              <p className="font-bold">Nhắc nhở tài chính kỳ {formatMonthLabel(latestMonth)}</p>
              <ul className="list-inside list-disc space-y-0.5 text-xs text-amber-900">
                {budgetAlerts.map(({ budget, usage, category }) => (
                  <li key={budget.id}>
                    Ngân sách <strong>{category?.name ?? 'Danh mục'}</strong> đã dùng{' '}
                    <strong>{usage.percent}%</strong> ({formatMoney(usage.spent, state.hideBalances)} /{' '}
                    {formatMoney(budget.limitAmount, state.hideBalances)}).
                  </li>
                ))}
                {unpaidBillsCount > 0 && (
                  <li>
                    Hiện có <strong>{unpaidBillsCount}</strong> hóa đơn định kỳ chưa đánh dấu thanh toán.
                  </li>
                )}
              </ul>
            </div>
            <Link
              to="/budgets"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-700"
            >
              Kiểm tra ngân sách →
            </Link>
          </div>
        </section>
      )}

      <SpendingCharts
        monthlySeries={monthlySeries}
        expenseBreakdown={expenseBreakdown}
        hideBalances={state.hideBalances}
        periodLabel={summaryMonth ? formatMonthLabel(summaryMonth) : 'Tất cả các tháng'}
      />

      <section aria-label="Danh sách giao dịch thu chi" className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Lịch sử giao dịch ({filteredTransactions.length})
              </h2>
              <p className="text-xs text-slate-600">
                Tìm kiếm nhanh và lọc theo loại, danh mục, ví tiền
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="self-start rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600 sm:self-auto"
            >
              Đặt lại bộ lọc
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <label htmlFor="search-tx" className="sr-only">
                Tìm kiếm giao dịch
              </label>
              <input
                id="search-tx"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm theo tiêu đề, ghi chú, địa điểm..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label htmlFor="filter-type" className="sr-only">
                Lọc theo loại giao dịch
              </label>
              <select
                id="filter-type"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'all' | TransactionType);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                <option value="all">Tất cả loại</option>
                <option value="expense">Khoản chi</option>
                <option value="income">Khoản thu</option>
                <option value="transfer">Chuyển ví</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-category" className="sr-only">
                Lọc theo danh mục
              </label>
              <select
                id="filter-category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                <option value="all">Tất cả danh mục</option>
                {state.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <label htmlFor="filter-wallet" className="sr-only">
                Lọc theo ví
              </label>
              <select
                id="filter-wallet"
                value={walletFilter}
                onChange={(e) => {
                  setWalletFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                <option value="all">Tất cả ví</option>
                {state.wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              <label htmlFor="sort-tx" className="sr-only">
                Sắp xếp giao dịch
              </label>
              <select
                id="sort-tx"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortOption);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                <option value="date-desc">Mới nhất</option>
                <option value="date-asc">Cũ nhất</option>
                <option value="amount-desc">Số tiền cao</option>
                <option value="amount-asc">Số tiền thấp</option>
              </select>
            </div>
          </div>
        </div>

        {paginatedTransactions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-base font-bold text-slate-800">
              Không tìm thấy giao dịch phù hợp
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Thử thay đổi từ khóa tìm kiếm hoặc thêm giao dịch mới.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Xóa bộ lọc
              </button>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
              >
                + Thêm giao dịch
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedTransactions.map((tx) => (
              <TransactionCard
                key={tx.id}
                transaction={tx}
                category={state.categories.find((c) => c.id === tx.categoryId)}
                wallet={state.wallets.find((w) => w.id === tx.walletId)}
                toWallet={
                  tx.toWalletId
                    ? state.wallets.find((w) => w.id === tx.toWalletId)
                    : undefined
                }
                isUnusual={unusualIds.has(tx.id)}
                hideBalances={state.hideBalances}
              />
            ))}
          </div>
        )}

        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredTransactions.length}
          pageSize={pageSize}
          onPageChange={(page) => setCurrentPage(page)}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </section>
    </div>
  );
}
