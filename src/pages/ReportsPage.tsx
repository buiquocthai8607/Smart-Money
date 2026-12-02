import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmModal } from '../components/ConfirmModal';
import { SpendingCharts } from '../components/SpendingCharts';
import { useFinance } from '../context/financeContextDef';
import {
  buildExpenseBreakdown,
  buildMonthlySeries,
  computePeriodTotals,
  computeWalletBalance,
  exportTransactionsToCsv,
  findUnusualExpenseIds,
  formatMoney,
  formatMonthLabel,
  getMonthKey,
} from '../financeHelpers';

interface ReportsPageProps {
  onNotify: (message: string) => void;
}

export function ReportsPage({ onNotify }: ReportsPageProps) {
  const { state, resetDemoData } = useFinance();
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-12');
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const tx of state.transactions) {
      set.add(getMonthKey(tx.date));
    }
    return Array.from(set).sort().reverse();
  }, [state.transactions]);

  const monthTotals = useMemo(
    () => computePeriodTotals(state.transactions, selectedMonth),
    [state.transactions, selectedMonth],
  );

  const monthlySeries = useMemo(
    () => buildMonthlySeries(state.transactions, 6),
    [state.transactions],
  );

  const expenseBreakdown = useMemo(
    () =>
      buildExpenseBreakdown(
        state.transactions,
        state.categories,
        selectedMonth === 'all' ? undefined : selectedMonth,
      ),
    [state.transactions, state.categories, selectedMonth],
  );

  const unusualTransactions = useMemo(() => {
    const ids = findUnusualExpenseIds(state.transactions);
    return state.transactions.filter((tx) => ids.has(tx.id));
  }, [state.transactions]);

  const essentialRatio = useMemo(() => {
    let essential = 0;
    let nonEssential = 0;
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') {
        continue;
      }
      if (tx.tag === 'essential') {
        essential += tx.amount;
      } else if (tx.tag === 'non-essential') {
        nonEssential += tx.amount;
      }
    }
    const total = essential + nonEssential;
    return total > 0 ? Math.round((essential / total) * 100) : 0;
  }, [state.transactions]);

  const totalCurrentBalance = useMemo(
    () =>
      state.wallets.reduce(
        (sum, w) => sum + computeWalletBalance(w, state.transactions),
        0,
      ),
    [state.wallets, state.transactions],
  );

  const unpaidBillsTotal = useMemo(
    () =>
      state.bills
        .filter((b) => !b.isPaid)
        .reduce((sum, b) => sum + b.amount, 0),
    [state.bills],
  );

  const topCategory = expenseBreakdown[0];

  const handleExportCsv = (): void => {
    const filtered =
      selectedMonth === 'all'
        ? state.transactions
        : state.transactions.filter((tx) => getMonthKey(tx.date) === selectedMonth);

    const csvContent = exportTransactionsToCsv(
      filtered,
      state.categories,
      state.wallets,
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart-money-bao-cao-${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`Đã xuất báo cáo CSV (${filtered.length} giao dịch).`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Báo cáo & Phân tích thông minh
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tổng hợp xu hướng chi tiêu, phát hiện khoản chi bất thường và xuất báo cáo CSV
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Chọn kỳ báo cáo"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
          >
            <option value="all">Toàn bộ các tháng</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Xuất CSV
          </button>
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Khôi phục dữ liệu mẫu
          </button>
        </div>
      </div>

      <section
        aria-label="Nhận xét tài chính thông minh"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">
            Tóm tắt kỳ {selectedMonth === 'all' ? 'tổng hợp' : formatMonthLabel(selectedMonth)}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {topCategory
              ? `Nhóm chi lớn nhất là "${topCategory.name}" chiếm ${topCategory.percent}% tổng chi (${formatMoney(topCategory.amount, state.hideBalances)}).`
              : 'Chưa ghi nhận khoản chi nào trong kỳ đã chọn.'}
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Tỷ lệ chi thiết yếu (toàn lịch sử): <strong>{essentialRatio}%</strong>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">
            Dự báo số dư cuối kỳ (ước tính)
          </h2>
          <p className="mt-2 text-2xl font-extrabold text-brand-700">
            {formatMoney(totalCurrentBalance - unpaidBillsTotal, state.hideBalances)}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Giả định: lấy tổng số dư hiện tại ({formatMoney(totalCurrentBalance, state.hideBalances)}) trừ các hóa đơn định kỳ chưa thanh toán ({formatMoney(unpaidBillsTotal, state.hideBalances)}).
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">
            Khoản chi cao bất thường ({unusualTransactions.length})
          </h2>
          {unusualTransactions.length === 0 ? (
            <p className="mt-2 text-xs text-slate-600">
              Không phát hiện khoản chi nào vượt quá 1,8 lần mức trung bình danh mục.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {unusualTransactions.slice(0, 3).map((tx) => (
                <li key={tx.id} className="flex items-center justify-between gap-2">
                  <Link
                    to={`/item/${tx.id}`}
                    className="truncate font-semibold text-brand-700 hover:underline"
                  >
                    {tx.title}
                  </Link>
                  <span className="shrink-0 font-bold text-rose-700">
                    {formatMoney(tx.amount, state.hideBalances)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <SpendingCharts
        monthlySeries={monthlySeries}
        expenseBreakdown={expenseBreakdown}
        hideBalances={state.hideBalances}
        periodLabel={
          selectedMonth === 'all' ? 'Toàn bộ' : formatMonthLabel(selectedMonth)
        }
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Bảng tổng hợp chỉ số kỳ {selectedMonth === 'all' ? 'toàn bộ' : formatMonthLabel(selectedMonth)}
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-600">Tổng thu kỳ</p>
            <p className="mt-1 text-lg font-bold text-brand-700">
              {formatMoney(monthTotals.income, state.hideBalances)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-600">Tổng chi kỳ</p>
            <p className="mt-1 text-lg font-bold text-rose-700">
              {formatMoney(monthTotals.expense, state.hideBalances)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-600">Chênh lệch ròng</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {formatMoney(monthTotals.net, state.hideBalances)}
            </p>
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={resetModalOpen}
        title="Khôi phục dữ liệu mẫu ban đầu?"
        message="Toàn bộ giao dịch, ví và ngân sách bạn đã chỉnh sửa trong trình duyệt sẽ được đặt lại về bộ dữ liệu mẫu 28 giao dịch ban đầu."
        confirmLabel="Khôi phục ngay"
        onConfirm={() => {
          resetDemoData();
          setResetModalOpen(false);
          onNotify('Đã khôi phục dữ liệu mẫu ban đầu.');
        }}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
}
