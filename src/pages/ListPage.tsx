import { useEffect, useMemo, useState } from 'react';
import { ExpenseCalendar } from '../components/ExpenseCalendar';
import { MonthlyCoachCard } from '../components/MonthlyCoachCard';
import type { QuickTxPreset } from '../components/MultiStepTransactionModal';
import { Pagination } from '../components/Pagination';
import { SpendingCharts } from '../components/SpendingCharts';
import { TransactionCard } from '../components/TransactionCard';
import { useAuth } from '../context/authContextDef';
import { useFinance } from '../context/financeContextDef';
import {
  buildExpenseBreakdown,
  buildMonthlyCoachSummary,
  buildMonthlySeries,
  computePeriodTotals,
  computeWalletBalance,
  exportTransactionsToCsv,
  findUnusualExpenseIds,
  formatMoney,
  formatMonthLabel,
  getMonthKey,
} from '../financeHelpers';
import type { TransactionType } from '../types';
import { debounce } from '../utils';

interface ListPageProps {
  onOpenNewTransaction: (preset?: string | QuickTxPreset) => void;
  onNotify: (message: string) => void;
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export function ListPage({ onOpenNewTransaction, onNotify }: ListPageProps) {
  const { currentUser, markSalaryReceived } = useAuth();
  const { state, addTransaction } = useFinance();

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const tx of state.transactions) {
      months.add(getMonthKey(tx.date));
    }
    return Array.from(months).sort().reverse();
  }, [state.transactions]);

  const fallbackCurrentMonth = new Date().toISOString().slice(0, 7);
  const latestMonth = availableMonths[0] ?? fallbackCurrentMonth;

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

  const coachMonthKey = summaryMonth ?? latestMonth;
  const coachSummary = useMemo(
    () =>
      buildMonthlyCoachSummary(
        state.transactions,
        state.categories,
        state.budgets,
        coachMonthKey,
        state.hideBalances,
      ),
    [
      state.transactions,
      state.categories,
      state.budgets,
      coachMonthKey,
      state.hideBalances,
    ],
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

  const handleExportCsv = (): void => {
    const csvContent = exportTransactionsToCsv(
      filteredTransactions,
      state.categories,
      state.wallets,
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart-money-${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`Đã xuất báo cáo CSV (${filteredTransactions.length} giao dịch).`);
  };

  const handleConfirmReceiveSalary = (): void => {
    const salary = currentUser?.estimatedSalary ?? 0;
    if (salary <= 0) {
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const monthNumber = Number(todayIso.slice(5, 7));
    const bankWalletId =
      state.wallets.find((w) => w.type === 'bank')?.id ??
      state.wallets[0]?.id ??
      '';

    addTransaction({
      title: `Lương chính tháng ${monthNumber}`,
      type: 'income',
      amount: salary,
      date: todayIso,
      categoryId: 'cat-inc-salary',
      walletId: bankWalletId,
      tag: 'work',
      note: 'Xác nhận đã nhận lương tháng từ Dashboard',
      isRecurring: true,
    });
    markSalaryReceived();
    onNotify(`Đã ghi nhận lương tháng này (+${formatMoney(salary, false)}).`);
  };

  const showPendingSalaryCard =
    Boolean(currentUser) &&
    currentUser?.salaryReceivedThisMonth === false &&
    (currentUser?.estimatedSalary ?? 0) > 0;

  return (
    <div className="space-y-6">
      <section aria-label="Tổng quan thu chi cá nhân">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Tổng quan tháng
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Nắm bắt nhanh số dư, thu chi theo ngày và sức khỏe tài chính cá nhân
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="overview-month" className="text-xs font-semibold text-slate-700">
              Kỳ xem:
            </label>
            <select
              id="overview-month"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setCurrentPage(1);
              }}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="all">Tất cả các tháng</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Xuất CSV
            </button>
          </div>
        </div>

        {showPendingSalaryCard && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-amber-950">
                Lương dự kiến tháng này:{' '}
                <span className="tabular-nums">
                  {formatMoney(currentUser?.estimatedSalary ?? 0, state.hideBalances)}
                </span>{' '}
                (Chưa nhận)
              </p>
              <p className="text-xs text-amber-900">
                Khi nhận được lương, bấm nút bên cạnh để hệ thống tự động cộng vào số dư ví.
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmReceiveSalary}
              className="shrink-0 rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
            >
              ✓ Đã nhận lương tháng này
            </button>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-brand-700 p-5 text-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-brand-100">Tổng số dư hiện tại</p>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/15" aria-hidden="true">
                <svg className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="5" width="20" height="14" rx="2.5" />
                  <path d="M16 12h4" />
                </svg>
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">
              {formatMoney(totalBalance, state.hideBalances)}
            </p>
            <p className="mt-2 text-xs text-brand-100">
              {state.wallets.filter((w) => !w.isHidden).length} ví đang hoạt động
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600">Tổng thu nhập</p>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points="17 6 23 6 23 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-brand-700 tabular-nums">
              +{formatMoney(periodTotals.income, state.hideBalances)}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {summaryMonth ? formatMonthLabel(summaryMonth) : 'Toàn bộ lịch sử'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600">Tổng chi tiêu</p>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-700" aria-hidden="true">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points="17 18 23 18 23 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-rose-700 tabular-nums">
              -{formatMoney(periodTotals.expense, state.hideBalances)}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Không tính chuyển tiền nội bộ
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600">Dòng tiền ròng</p>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700" aria-hidden="true">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold tabular-nums ${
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

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3 shadow-sm">
          <span className="mr-1 text-xs font-bold text-slate-700">Ghi nhanh:</span>
          <button
            type="button"
            onClick={() =>
              onOpenNewTransaction({ type: 'expense', categoryId: 'cat-exp-food' })
            }
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            + Ăn uống
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenNewTransaction({
                type: 'expense',
                categoryId: 'cat-exp-transport',
              })
            }
            className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
          >
            + Đi lại
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenNewTransaction({
                type: 'expense',
                categoryId: 'cat-exp-shopping',
              })
            }
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
          >
            + Mua sắm
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenNewTransaction({ type: 'income', categoryId: 'cat-inc-salary' })
            }
            className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-900 hover:bg-brand-100"
          >
            + Khoản thu
          </button>
          <button
            type="button"
            onClick={() => onOpenNewTransaction({ type: 'transfer' })}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            ⇄ Chuyển ví
          </button>
        </div>
      </section>

      <MonthlyCoachCard summary={coachSummary} />

      <ExpenseCalendar
        transactions={state.transactions}
        categories={state.categories}
        wallets={state.wallets}
        hideBalances={state.hideBalances}
        onAddForDate={(isoDate) => onOpenNewTransaction(isoDate)}
      />

      <SpendingCharts
        monthlySeries={monthlySeries}
        expenseBreakdown={expenseBreakdown}
        hideBalances={state.hideBalances}
        periodLabel={summaryMonth ? formatMonthLabel(summaryMonth) : 'Tất cả các tháng'}
      />

      <section aria-label="Danh sách giao dịch thu chi" className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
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
              className="min-h-[36px] self-start rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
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
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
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
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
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
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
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
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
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
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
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
              Chưa có giao dịch phù hợp
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Thử đặt lại bộ lọc hoặc bấm nút bên dưới để thêm giao dịch mới.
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
                onClick={() => onOpenNewTransaction()}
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
