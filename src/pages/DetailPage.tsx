import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import receiptPreviewUrl from '../assets/receipt-preview.svg';
import { ConfirmModal } from '../components/ConfirmModal';
import { MultiStepTransactionModal } from '../components/MultiStepTransactionModal';
import { useFinance } from '../context/financeContextDef';
import {
  findUnusualExpenseIds,
  formatMoney,
  formatShortDate,
  getTagLabel,
  getTypeLabel,
} from '../financeHelpers';

interface DetailPageProps {
  onNotify: (message: string) => void;
}

export function DetailPage({ onNotify }: DetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, addTransaction, deleteTransaction } = useFinance();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const transaction = state.transactions.find((tx) => tx.id === id);

  const unusualIds = useMemo(
    () => findUnusualExpenseIds(state.transactions),
    [state.transactions],
  );

  if (!transaction) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">
          Không tìm thấy giao dịch
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Giao dịch này có thể đã bị xóa hoặc đường dẫn không tồn tại.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          ← Quay lại danh sách giao dịch
        </Link>
      </div>
    );
  }

  const category = state.categories.find((c) => c.id === transaction.categoryId);
  const wallet = state.wallets.find((w) => w.id === transaction.walletId);
  const toWallet = transaction.toWalletId
    ? state.wallets.find((w) => w.id === transaction.toWalletId)
    : undefined;

  const relatedTransactions = state.transactions
    .filter(
      (tx) => tx.id !== transaction.id && tx.categoryId === transaction.categoryId,
    )
    .slice(0, 3);

  const handleDuplicate = (): void => {
    const cloned = addTransaction({
      title: `${transaction.title} (Nhân bản)`,
      type: transaction.type,
      amount: transaction.amount,
      date: new Date().toISOString().slice(0, 10),
      categoryId: transaction.categoryId,
      walletId: transaction.walletId,
      toWalletId: transaction.toWalletId,
      tag: transaction.tag,
      note: transaction.note,
      merchant: transaction.merchant,
      receiptEmail: transaction.receiptEmail,
      isRecurring: transaction.isRecurring,
    });
    onNotify('Đã nhân bản giao dịch sang ngày hôm nay.');
    navigate(`/item/${cloned.id}`);
  };

  const handleConfirmDelete = (): void => {
    deleteTransaction(transaction.id);
    setDeleteModalOpen(false);
    onNotify('Đã xóa giao dịch và cập nhật lại số dư.');
    navigate('/');
  };

  const amountColor =
    transaction.type === 'income'
      ? 'text-brand-700'
      : transaction.type === 'expense'
        ? 'text-rose-700'
        : 'text-sky-700';

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        <Link
          to="/"
          className="font-semibold text-brand-700 hover:text-brand-800 hover:underline focus:outline-none focus:ring-2 focus:ring-brand-600"
        >
          ← Tổng quan giao dịch
        </Link>
        <span className="text-slate-400" aria-hidden="true">
          /
        </span>
        <span className="truncate font-medium text-slate-700">
          {transaction.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
                  {getTypeLabel(transaction.type)}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {getTagLabel(transaction.tag)}
                </span>
                {transaction.isRecurring && (
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
                    Định kỳ hằng tháng
                  </span>
                )}
                {unusualIds.has(transaction.id) && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                    Chi cao hơn mức bình quân
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
                {transaction.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Mã giao dịch: <code>{transaction.id}</code>
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-slate-600">Số tiền</p>
              <p className={`mt-1 text-3xl font-extrabold ${amountColor}`}>
                {transaction.type === 'income'
                  ? '+'
                  : transaction.type === 'expense'
                    ? '-'
                    : ''}
                {formatMoney(transaction.amount, state.hideBalances)}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-600">Ngày ghi nhận</dt>
              <dd className="mt-1 text-sm font-bold text-slate-900">
                {formatShortDate(transaction.date)}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-600">
                {transaction.type === 'transfer' ? 'Luồng chuyển ví' : 'Ví thanh toán'}
              </dt>
              <dd className="mt-1 text-sm font-bold text-slate-900">
                {transaction.type === 'transfer'
                  ? `${wallet?.name ?? 'Ví'} → ${toWallet?.name ?? 'Ví'}`
                  : wallet?.name ?? 'Không xác định'}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-600">Danh mục</dt>
              <dd className="mt-1 text-sm font-bold text-slate-900">
                {transaction.type === 'transfer'
                  ? 'Chuyển tiền nội bộ'
                  : category?.name ?? 'Khác'}
              </dd>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-600">
                Địa điểm / Đối tác
              </dt>
              <dd className="mt-1 text-sm font-bold text-slate-900">
                {transaction.merchant || 'Chưa cập nhật'}
              </dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-slate-200 p-4">
            <h2 className="text-sm font-bold text-slate-900">Ghi chú chi tiết</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {transaction.note || 'Không có ghi chú bổ sung cho giao dịch này.'}
            </p>
            {transaction.receiptEmail && (
              <p className="mt-2 text-xs text-slate-600">
                Email nhận chứng từ: <strong>{transaction.receiptEmail}</strong>
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
            >
              Chỉnh sửa giao dịch
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              Nhân bản sang hôm nay
            </button>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-800 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-600"
            >
              Xóa giao dịch
            </button>
          </div>
        </article>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              Chứng từ & Biên lai điện tử
            </h2>
            <img
              src={receiptPreviewUrl}
              alt={`Biên lai minh họa cho giao dịch ${transaction.title}`}
              className="mt-3 w-full rounded-xl border border-brand-100"
            />
            <p className="mt-2 text-xs text-slate-600">
              Dữ liệu được lưu trữ cục bộ trên trình duyệt (localStorage) và đồng bộ tự động với số dư ví.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              Giao dịch cùng danh mục
            </h2>
            {relatedTransactions.length === 0 ? (
              <p className="mt-2 text-xs text-slate-600">
                Chưa có giao dịch nào khác trong danh mục này.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {relatedTransactions.map((rel) => (
                  <li key={rel.id}>
                    <Link
                      to={`/item/${rel.id}`}
                      className="block rounded-xl border border-slate-200 p-3 hover:border-brand-300 hover:bg-brand-50/40 focus:outline-none focus:ring-2 focus:ring-brand-600"
                    >
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {rel.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
                        <span>{formatShortDate(rel.date)}</span>
                        <span className="font-bold text-slate-900">
                          {formatMoney(rel.amount, state.hideBalances)}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <MultiStepTransactionModal
        isOpen={editModalOpen}
        editingTransaction={transaction}
        onClose={() => setEditModalOpen(false)}
        onSaved={onNotify}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Xác nhận xóa giao dịch"
        message={
          <span>
            Bạn có chắc muốn xóa giao dịch{' '}
            <strong>{transaction.title}</strong> với số tiền{' '}
            <strong>{formatMoney(transaction.amount, state.hideBalances)}</strong>?
            Số dư ví và thống kê sẽ được tự động tính lại.
          </span>
        }
        confirmLabel="Xóa vĩnh viễn"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
