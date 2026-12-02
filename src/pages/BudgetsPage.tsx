import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFinance } from '../context/financeContextDef';
import {
  computeBudgetUsage,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
} from '../financeHelpers';

interface BudgetsPageProps {
  onNotify: (message: string) => void;
}

export function BudgetsPage({ onNotify }: BudgetsPageProps) {
  const {
    state,
    upsertBudget,
    copyPreviousMonthBudgets,
    addGoal,
    contributeGoal,
    toggleBillPaid,
  } = useFinance();

  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [budgetCategoryId, setBudgetCategoryId] = useState('cat-exp-food');
  const [budgetLimit, setBudgetLimit] = useState('3000000');
  const [budgetThreshold, setBudgetThreshold] = useState('80');

  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState('2027-06-30');
  const [goalDesc, setGoalDesc] = useState('');
  const [goalError, setGoalError] = useState('');

  const [contributionAmounts, setContributionAmounts] = useState<
    Record<string, string>
  >({});

  const expenseCategories = useMemo(
    () => state.categories.filter((c) => c.type === 'expense'),
    [state.categories],
  );

  const monthBudgets = useMemo(
    () => state.budgets.filter((b) => b.month === selectedMonth),
    [state.budgets, selectedMonth],
  );

  const handleSaveBudget = (event: React.FormEvent): void => {
    event.preventDefault();
    const limit = Number(budgetLimit);
    const threshold = Number(budgetThreshold);
    if (Number.isNaN(limit) || limit <= 0) {
      onNotify('Hạn mức ngân sách phải lớn hơn 0.');
      return;
    }
    upsertBudget({
      categoryId: budgetCategoryId,
      month: selectedMonth,
      limitAmount: Math.round(limit),
      alertThreshold: Number.isNaN(threshold) ? 80 : Math.min(100, Math.max(10, threshold)),
    });
    onNotify(`Đã lưu ngân sách kỳ ${formatMonthLabel(selectedMonth)}.`);
  };

  const handleCopyPrevious = (): void => {
    const [yStr, mStr] = selectedMonth.split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    const prevDate = new Date(year, month - 2, 1);
    const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    const added = copyPreviousMonthBudgets(selectedMonth, prevKey);
    if (added === 0) {
      onNotify(`Không có ngân sách mới nào để sao chép từ ${formatMonthLabel(prevKey)}.`);
    } else {
      onNotify(`Đã sao chép ${added} hạn mức từ ${formatMonthLabel(prevKey)}.`);
    }
  };

  const handleAddGoal = (event: React.FormEvent): void => {
    event.preventDefault();
    const target = Number(goalTarget);
    if (goalName.trim().length < 3) {
      setGoalError('Tên mục tiêu cần ít nhất 3 ký tự.');
      return;
    }
    if (Number.isNaN(target) || target <= 0) {
      setGoalError('Số tiền mục tiêu phải lớn hơn 0.');
      return;
    }
    addGoal({
      name: goalName.trim(),
      targetAmount: Math.round(target),
      currentAmount: 0,
      targetDate: goalDate,
      description: goalDesc.trim() || 'Mục tiêu tiết kiệm cá nhân',
    });
    setGoalName('');
    setGoalTarget('');
    setGoalDesc('');
    setGoalError('');
    onNotify('Đã tạo mục tiêu tiết kiệm mới.');
  };

  const handleContribute = (goalId: string): void => {
    const raw = contributionAmounts[goalId] ?? '';
    const amount = Number(raw);
    if (Number.isNaN(amount) || amount <= 0) {
      onNotify('Số tiền đóng góp phải lớn hơn 0.');
      return;
    }
    contributeGoal(goalId, Math.round(amount), 'Đóng góp bổ sung');
    setContributionAmounts((prev) => ({ ...prev, [goalId]: '' }));
    onNotify(`Đã ghi nhận đóng góp ${formatMoney(amount, false)}.`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Ngân sách, Mục tiêu & Hóa đơn
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kiểm soát hạn mức chi tiêu theo tháng, theo dõi quỹ tiết kiệm và lịch thanh toán
          </p>
        </div>
        <Link
          to="/"
          className="self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
        >
          ← Về tổng quan
        </Link>
      </div>

      <section
        aria-label="Ngân sách theo danh mục"
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Ngân sách tháng {formatMonthLabel(selectedMonth)}
            </h2>
            <p className="text-xs text-slate-600">
              Cảnh báo tự động khi chi tiêu đạt ngưỡng cài đặt
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="budget-month" className="text-xs font-semibold text-slate-700">
              Chọn tháng:
            </label>
            <input
              id="budget-month"
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
            <button
              type="button"
              onClick={handleCopyPrevious}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sao chép tháng trước
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {monthBudgets.map((budget) => {
            const cat = state.categories.find((c) => c.id === budget.categoryId);
            const usage = computeBudgetUsage(budget, state.transactions);
            const barColor =
              usage.status === 'danger'
                ? 'bg-rose-600'
                : usage.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-brand-600';

            return (
              <div
                key={budget.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {cat?.name ?? 'Danh mục'}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      usage.status === 'danger'
                        ? 'bg-rose-100 text-rose-800'
                        : usage.status === 'warning'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-brand-100 text-brand-800'
                    }`}
                  >
                    {usage.percent}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={Math.min(100, usage.percent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Tiến độ ngân sách ${cat?.name ?? ''}`}
                  className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
                >
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${Math.min(100, usage.percent)}%` }}
                  />
                </div>

                <div className="mt-3 flex justify-between text-xs text-slate-600">
                  <span>Đã chi: {formatMoney(usage.spent, state.hideBalances)}</span>
                  <span>Hạn mức: {formatMoney(budget.limitAmount, state.hideBalances)}</span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-700">
                  {usage.remaining >= 0
                    ? `Còn lại: ${formatMoney(usage.remaining, state.hideBalances)}`
                    : `Vượt hạn mức: ${formatMoney(Math.abs(usage.remaining), state.hideBalances)}`}
                </p>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleSaveBudget}
          className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label htmlFor="bud-cat" className="block text-xs font-semibold text-slate-700">
              Danh mục chi
            </label>
            <select
              id="bud-cat"
              value={budgetCategoryId}
              onChange={(e) => setBudgetCategoryId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bud-limit" className="block text-xs font-semibold text-slate-700">
              Hạn mức (VNĐ)
            </label>
            <input
              id="bud-limit"
              type="number"
              min={50000}
              step={50000}
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="bud-threshold" className="block text-xs font-semibold text-slate-700">
              Ngưỡng cảnh báo (%)
            </label>
            <input
              id="bud-threshold"
              type="number"
              min={10}
              max={100}
              value={budgetThreshold}
              onChange={(e) => setBudgetThreshold(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="h-10 w-full rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
            >
              Lưu ngân sách
            </button>
          </div>
        </form>
      </section>

      <section
        aria-label="Mục tiêu tiết kiệm"
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900">Mục tiêu tiết kiệm</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.goals.map((goal) => {
            const percent =
              goal.targetAmount > 0
                ? Math.min(
                    100,
                    Math.round((goal.currentAmount / goal.targetAmount) * 100),
                  )
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

            return (
              <article
                key={goal.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {goal.name}
                    </h3>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-800">
                      {percent}%
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{goal.description}</p>
                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="mt-2.5 space-y-0.5 text-xs text-slate-700">
                    <p>
                      Đã góp:{' '}
                      <strong>{formatMoney(goal.currentAmount, state.hideBalances)}</strong> /{' '}
                      {formatMoney(goal.targetAmount, state.hideBalances)}
                    </p>
                    <p>
                      Còn thiếu: {formatMoney(remaining, state.hideBalances)} · Mục tiêu:{' '}
                      {formatShortDate(goal.targetDate)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                  <label htmlFor={`contrib-${goal.id}`} className="sr-only">
                    Số tiền đóng góp cho {goal.name}
                  </label>
                  <input
                    id={`contrib-${goal.id}`}
                    type="number"
                    min={10000}
                    step={50000}
                    placeholder="Nhập số tiền góp..."
                    value={contributionAmounts[goal.id] ?? ''}
                    onChange={(e) =>
                      setContributionAmounts((prev) => ({
                        ...prev,
                        [goal.id]: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleContribute(goal.id)}
                    className="shrink-0 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                  >
                    + Góp
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <form
          onSubmit={handleAddGoal}
          className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <input
            type="text"
            aria-label="Tên mục tiêu tiết kiệm mới"
            placeholder="Tên mục tiêu mới..."
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
          <input
            type="number"
            aria-label="Số tiền cần đạt"
            placeholder="Số tiền cần đạt (VNĐ)"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
          <input
            type="date"
            aria-label="Ngày dự kiến hoàn thành"
            value={goalDate}
            onChange={(e) => setGoalDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
          <input
            type="text"
            aria-label="Mô tả mục tiêu"
            placeholder="Mô tả ngắn..."
            value={goalDesc}
            onChange={(e) => setGoalDesc(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
          <button
            type="submit"
            className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            + Tạo mục tiêu
          </button>
        </form>
        {goalError && <p className="text-xs font-medium text-rose-700">{goalError}</p>}
      </section>

      <section
        aria-label="Lịch thanh toán hóa đơn"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900">
          Lịch nhắc thanh toán hóa đơn định kỳ
        </h2>
        <div className="mt-4 divide-y divide-slate-100">
          {state.bills.map((bill) => (
            <div
              key={bill.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{bill.title}</p>
                <p className="text-xs text-slate-600">
                  Hạn thanh toán: {formatShortDate(bill.dueDate)} ·{' '}
                  {formatMoney(bill.amount, state.hideBalances)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleBillPaid(bill.id)}
                className={`self-start rounded-lg px-3 py-1.5 text-xs font-semibold sm:self-auto ${
                  bill.isPaid
                    ? 'bg-brand-100 text-brand-800'
                    : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                {bill.isPaid ? 'Đã thanh toán' : 'Đánh dấu đã trả'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
