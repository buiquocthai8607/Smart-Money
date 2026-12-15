import { useEffect, useMemo, useRef, useState } from 'react';
import { useFinance } from '../context/financeContextDef';
import {
  computeBudgetUsage,
  computeWalletBalance,
  formatMoney,
  getMonthKey,
  getTagLabel,
  getTypeLabel,
  suggestCategoryFromTitle,
} from '../financeHelpers';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { Transaction, TransactionTag, TransactionType } from '../types';
import { validateEmail } from '../utils';

export interface QuickTxPreset {
  date?: string;
  type?: TransactionType;
  categoryId?: string;
}

interface MultiStepTransactionModalProps {
  isOpen: boolean;
  editingTransaction?: Transaction;
  initialDate?: string;
  initialPreset?: QuickTxPreset;
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface FormValues {
  type: TransactionType;
  amount: string;
  walletId: string;
  toWalletId: string;
  date: string;
  categoryId: string;
  title: string;
  tag: TransactionTag;
  merchant: string;
  receiptEmail: string;
  note: string;
  isRecurring: boolean;
}

interface FormErrors {
  amount?: string;
  walletId?: string;
  toWalletId?: string;
  date?: string;
  categoryId?: string;
  title?: string;
  receiptEmail?: string;
}

function buildInitialValues(
  editing: Transaction | undefined,
  defaultWalletId: string,
  secondWalletId: string,
  defaultExpenseCatId: string,
  initialDate?: string,
  initialPreset?: QuickTxPreset,
): FormValues {
  if (editing) {
    return {
      type: editing.type,
      amount: String(editing.amount),
      walletId: editing.walletId,
      toWalletId: editing.toWalletId ?? secondWalletId,
      date: editing.date,
      categoryId: editing.categoryId,
      title: editing.title,
      tag: editing.tag,
      merchant: editing.merchant ?? '',
      receiptEmail: editing.receiptEmail ?? '',
      note: editing.note,
      isRecurring: Boolean(editing.isRecurring),
    };
  }
  const type = initialPreset?.type ?? 'expense';
  return {
    type,
    amount: '',
    walletId: defaultWalletId,
    toWalletId: secondWalletId,
    date: initialPreset?.date ?? initialDate ?? new Date().toISOString().slice(0, 10),
    categoryId:
      initialPreset?.categoryId ??
      (type === 'income' ? 'cat-inc-salary' : defaultExpenseCatId),
    title: '',
    tag: type === 'income' ? 'work' : 'essential',
    merchant: '',
    receiptEmail: '',
    note: '',
    isRecurring: false,
  };
}

export function MultiStepTransactionModal({
  isOpen,
  editingTransaction,
  initialDate,
  initialPreset,
  onClose,
  onSaved,
}: MultiStepTransactionModalProps) {
  const { state, addTransaction, updateTransaction } = useFinance();
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, dialogRef, onClose);

  const visibleWallets = useMemo(
    () => state.wallets.filter((w) => !w.isHidden),
    [state.wallets],
  );
  const firstWalletId = visibleWallets[0]?.id ?? state.wallets[0]?.id ?? '';
  const secondWalletId =
    visibleWallets[1]?.id ?? state.wallets[1]?.id ?? firstWalletId;
  const firstExpenseCatId =
    state.categories.find((c) => c.type === 'expense')?.id ?? '';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [values, setValues] = useState<FormValues>(() =>
    buildInitialValues(
      editingTransaction,
      firstWalletId,
      secondWalletId,
      firstExpenseCatId,
      initialDate,
      initialPreset,
    ),
  );
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setErrors({});
      setValues(
        buildInitialValues(
          editingTransaction,
          firstWalletId,
          secondWalletId,
          firstExpenseCatId,
          initialDate,
          initialPreset,
        ),
      );
    }
  }, [isOpen, editingTransaction, firstWalletId, secondWalletId, firstExpenseCatId, initialDate, initialPreset]);

  const availableCategories = useMemo(() => {
    if (values.type === 'transfer') {
      return [];
    }
    return state.categories.filter((c) => c.type === values.type);
  }, [state.categories, values.type]);

  if (!isOpen) {
    return null;
  }

  const parsedAmount = Number(values.amount);

  const validateStep1 = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!values.amount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Số tiền phải là số dương lớn hơn 0.';
    }
    if (!values.walletId) {
      nextErrors.walletId = 'Vui lòng chọn ví giao dịch.';
    }
    if (values.type === 'transfer') {
      if (!values.toWalletId) {
        nextErrors.toWalletId = 'Vui lòng chọn ví đích.';
      } else if (values.toWalletId === values.walletId) {
        nextErrors.toWalletId = 'Ví đích phải khác ví nguồn.';
      }
    }
    if (!values.date || Number.isNaN(Date.parse(values.date))) {
      nextErrors.date = 'Ngày giao dịch không hợp lệ.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const nextErrors: FormErrors = {};
    if (values.title.trim().length < 3) {
      nextErrors.title = 'Tiêu đề giao dịch cần ít nhất 3 ký tự.';
    }
    if (values.type !== 'transfer' && !values.categoryId) {
      nextErrors.categoryId = 'Vui lòng chọn danh mục phù hợp.';
    }
    if (values.receiptEmail.trim() && !validateEmail(values.receiptEmail)) {
      nextErrors.receiptEmail = 'Email nhận biên lai chưa đúng định dạng.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleTypeChange = (nextType: TransactionType): void => {
    const firstCat = state.categories.find((c) => c.type === nextType)?.id ?? '';
    setValues((prev) => ({
      ...prev,
      type: nextType,
      categoryId: nextType === 'transfer' ? 'cat-inc-invest' : firstCat,
      tag: nextType === 'income' ? 'work' : prev.tag,
    }));
  };

  const handleTitleChange = (nextTitle: string): void => {
    const suggestedId = suggestCategoryFromTitle(
      nextTitle,
      values.type,
      state.categories,
    );
    setValues((prev) => ({
      ...prev,
      title: nextTitle,
      categoryId: suggestedId ?? prev.categoryId,
    }));
  };

  const handleNext = (): void => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleSubmit = (): void => {
    if (!validateStep1() || !validateStep2()) {
      return;
    }

    const payload: Omit<Transaction, 'id'> = {
      title: values.title.trim(),
      type: values.type,
      amount: Math.round(parsedAmount),
      date: values.date,
      categoryId:
        values.type === 'transfer' ? 'cat-inc-invest' : values.categoryId,
      walletId: values.walletId,
      toWalletId: values.type === 'transfer' ? values.toWalletId : undefined,
      tag: values.tag,
      note: values.note.trim(),
      merchant: values.merchant.trim() || undefined,
      receiptEmail: values.receiptEmail.trim() || undefined,
      isRecurring: values.isRecurring,
    };

    if (editingTransaction) {
      updateTransaction({ ...payload, id: editingTransaction.id });
      onSaved('Đã cập nhật giao dịch thành công.');
    } else {
      addTransaction(payload);
      onSaved('Đã ghi nhận giao dịch mới thành công.');
    }
    onClose();
  };

  const sourceWallet = state.wallets.find((w) => w.id === values.walletId);
  const destWallet = state.wallets.find((w) => w.id === values.toWalletId);
  const selectedCategory = state.categories.find((c) => c.id === values.categoryId);

  const currentWalletBalance = sourceWallet
    ? computeWalletBalance(sourceWallet, state.transactions)
    : 0;
  const projectedWalletBalance =
    values.type === 'income'
      ? currentWalletBalance + (Number.isNaN(parsedAmount) ? 0 : parsedAmount)
      : currentWalletBalance - (Number.isNaN(parsedAmount) ? 0 : parsedAmount);

  const matchingBudget =
    values.type === 'expense'
      ? state.budgets.find(
          (b) =>
            b.categoryId === values.categoryId &&
            b.month === getMonthKey(values.date),
        )
      : undefined;

  const budgetProjection = matchingBudget
    ? (() => {
        const usage = computeBudgetUsage(matchingBudget, state.transactions);
        const added = editingTransaction ? 0 : parsedAmount;
        const projectedSpent = usage.spent + (Number.isNaN(added) ? 0 : added);
        const projectedPercent =
          matchingBudget.limitAmount > 0
            ? Math.round((projectedSpent / matchingBudget.limitAmount) * 100)
            : 0;
        return {
          limit: matchingBudget.limitAmount,
          threshold: matchingBudget.alertThreshold,
          projectedSpent,
          projectedPercent,
        };
      })()
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
        tabIndex={-1}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl focus:outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="tx-modal-title" className="text-lg font-bold text-slate-900">
              {editingTransaction
                ? 'Chỉnh sửa giao dịch (3 bước)'
                : 'Ghi nhận giao dịch mới (3 bước)'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Kiểm tra dữ liệu từng bước để đảm bảo số dư và ngân sách chính xác
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu giao dịch"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <ol
          aria-label="Tiến trình nhập liệu 3 bước"
          className="mt-4 grid grid-cols-3 gap-2"
        >
          {[
            { num: 1, label: '1. Số tiền & Ví' },
            { num: 2, label: '2. Phân loại' },
            { num: 3, label: '3. Xác nhận' },
          ].map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <li
                key={item.num}
                className={`rounded-lg border px-2.5 py-2 text-center text-xs font-semibold ${
                  active
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : completed
                      ? 'border-brand-200 bg-brand-50/50 text-brand-700'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {item.label}
              </li>
            );
          })}
        </ol>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (step < 3) {
              handleNext();
            } else {
              handleSubmit();
            }
          }}
          className="mt-5 space-y-4"
          noValidate
        >
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <span className="block text-sm font-semibold text-slate-800">
                  Loại giao dịch
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['expense', 'income', 'transfer'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleTypeChange(t)}
                      aria-pressed={values.type === t}
                      className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-600 ${
                        values.type === t
                          ? 'border-brand-600 bg-brand-700 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {getTypeLabel(t)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="tx-amount"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Số tiền (VNĐ) <span className="text-rose-700">*</span>
                </label>
                <input
                  id="tx-amount"
                  type="number"
                  min={1000}
                  step={1000}
                  value={values.amount}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, amount: e.target.value }))
                  }
                  placeholder="Ví dụ: 150000"
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
                {!errors.amount && parsedAmount > 0 && (
                  <p className="mt-1 text-xs font-medium text-brand-700">
                    Hiển thị: {formatMoney(parsedAmount, false)}
                  </p>
                )}
                {errors.amount && (
                  <p id="tx-amount-error" className="mt-1 text-xs font-medium text-rose-700">
                    {errors.amount}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="tx-wallet"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    {values.type === 'transfer' ? 'Ví nguồn' : 'Ví thanh toán'}{' '}
                    <span className="text-rose-700">*</span>
                  </label>
                  <select
                    id="tx-wallet"
                    value={values.walletId}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, walletId: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  >
                    {visibleWallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                  {errors.walletId && (
                    <p className="mt-1 text-xs font-medium text-rose-700">
                      {errors.walletId}
                    </p>
                  )}
                </div>

                {values.type === 'transfer' ? (
                  <div>
                    <label
                      htmlFor="tx-to-wallet"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Ví đích <span className="text-rose-700">*</span>
                    </label>
                    <select
                      id="tx-to-wallet"
                      value={values.toWalletId}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          toWalletId: e.target.value,
                        }))
                      }
                      aria-invalid={Boolean(errors.toWalletId)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                    >
                      {visibleWallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                    {errors.toWalletId && (
                      <p className="mt-1 text-xs font-medium text-rose-700">
                        {errors.toWalletId}
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="tx-date"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Ngày giao dịch <span className="text-rose-700">*</span>
                    </label>
                    <input
                      id="tx-date"
                      type="date"
                      value={values.date}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, date: e.target.value }))
                      }
                      aria-invalid={Boolean(errors.date)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                    />
                    {errors.date && (
                      <p className="mt-1 text-xs font-medium text-rose-700">
                        {errors.date}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {values.type === 'transfer' && (
                <div>
                  <label
                    htmlFor="tx-date-transfer"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Ngày chuyển ví <span className="text-rose-700">*</span>
                  </label>
                  <input
                    id="tx-date-transfer"
                    type="date"
                    value={values.date}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  {errors.date && (
                    <p className="mt-1 text-xs font-medium text-rose-700">
                      {errors.date}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="tx-title"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Tiêu đề / Mô tả ngắn <span className="text-rose-700">*</span>
                </label>
                <input
                  id="tx-title"
                  type="text"
                  value={values.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Ví dụ: Cà phê học nhóm, Đổ xăng xe máy..."
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'tx-title-error' : undefined}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
                <p className="mt-1 text-xs text-slate-600">
                  Mẹo: nhập từ khóa như “cà phê”, “grab”, “lương”, “sách” để hệ thống tự gợi ý danh mục.
                </p>
                {errors.title && (
                  <p id="tx-title-error" className="mt-1 text-xs font-medium text-rose-700">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {values.type !== 'transfer' && (
                  <div>
                    <label
                      htmlFor="tx-category"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Danh mục <span className="text-rose-700">*</span>
                    </label>
                    <select
                      id="tx-category"
                      value={values.categoryId}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          categoryId: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                    >
                      {availableCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    {errors.categoryId && (
                      <p className="mt-1 text-xs font-medium text-rose-700">
                        {errors.categoryId}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="tx-tag"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Nhãn phân loại
                  </label>
                  <select
                    id="tx-tag"
                    value={values.tag}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        tag: e.target.value as TransactionTag,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  >
                    <option value="essential">Thiết yếu</option>
                    <option value="non-essential">Không thiết yếu</option>
                    <option value="work">Công việc / Học tập</option>
                    <option value="personal">Cá nhân</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="tx-merchant"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Địa điểm / Đối tác (tùy chọn)
                  </label>
                  <input
                    id="tx-merchant"
                    type="text"
                    value={values.merchant}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, merchant: e.target.value }))
                    }
                    placeholder="Ví dụ: Co.opmart, Highlands..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tx-email"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Email biên lai (tùy chọn)
                  </label>
                  <input
                    id="tx-email"
                    type="email"
                    value={values.receiptEmail}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        receiptEmail: e.target.value,
                      }))
                    }
                    placeholder="hoadon@example.com"
                    aria-invalid={Boolean(errors.receiptEmail)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  {errors.receiptEmail && (
                    <p className="mt-1 text-xs font-medium text-rose-700">
                      {errors.receiptEmail}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="tx-note"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Ghi chú chi tiết
                </label>
                <textarea
                  id="tx-note"
                  rows={2}
                  value={values.note}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, note: e.target.value }))
                  }
                  placeholder="Ghi chú thêm để dễ tra cứu sau này..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={values.isRecurring}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      isRecurring: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                />
                <span>Đánh dấu là khoản thu/chi định kỳ hằng tháng</span>
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Tóm tắt giao dịch chuẩn bị lưu
                </h3>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <dt className="text-slate-600">Loại giao dịch:</dt>
                  <dd className="font-semibold text-slate-900">
                    {getTypeLabel(values.type)}
                  </dd>
                  <dt className="text-slate-600">Tiêu đề:</dt>
                  <dd className="font-semibold text-slate-900">{values.title}</dd>
                  <dt className="text-slate-600">Số tiền:</dt>
                  <dd className="font-bold text-brand-700">
                    {formatMoney(parsedAmount, false)}
                  </dd>
                  <dt className="text-slate-600">Ví:</dt>
                  <dd className="font-semibold text-slate-900">
                    {values.type === 'transfer'
                      ? `${sourceWallet?.name ?? ''} → ${destWallet?.name ?? ''}`
                      : sourceWallet?.name ?? ''}
                  </dd>
                  {values.type !== 'transfer' && (
                    <>
                      <dt className="text-slate-600">Danh mục:</dt>
                      <dd className="font-semibold text-slate-900">
                        {selectedCategory?.name ?? 'Khác'}
                      </dd>
                    </>
                  )}
                  <dt className="text-slate-600">Ngày & Nhãn:</dt>
                  <dd className="font-medium text-slate-900">
                    {values.date} · {getTagLabel(values.tag)}
                  </dd>
                </dl>
              </div>

              <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
                <p className="font-semibold">
                  Số dư dự kiến ví {sourceWallet?.name}:{' '}
                  {formatMoney(projectedWalletBalance, state.hideBalances)}
                </p>
                {budgetProjection && (
                  <p className="mt-1 text-xs">
                    Ngân sách {selectedCategory?.name} sau giao dịch:{' '}
                    <strong>{budgetProjection.projectedPercent}%</strong> (
                    {formatMoney(budgetProjection.projectedSpent, state.hideBalances)} /{' '}
                    {formatMoney(budgetProjection.limit, state.hideBalances)})
                    {budgetProjection.projectedPercent >= budgetProjection.threshold &&
                      ' — Cảnh báo chạm/vượt ngưỡng ngân sách!'}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                ← Quay lại
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                Hủy bỏ
              </button>
            )}

            {step < 3 ? (
              <button
                type="submit"
                className="rounded-xl bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
              >
                Tiếp tục →
              </button>
            ) : (
              <button
                type="submit"
                className="rounded-xl bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
              >
                {editingTransaction ? 'Lưu thay đổi' : 'Hoàn tất & Lưu'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
