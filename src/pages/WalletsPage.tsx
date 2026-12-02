import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFinance } from '../context/financeContextDef';
import { computeWalletBalance, formatMoney } from '../financeHelpers';
import type { WalletType } from '../types';

interface WalletsPageProps {
  onNotify: (message: string) => void;
  onOpenNewTransaction: () => void;
}

function getWalletTypeLabel(type: WalletType): string {
  switch (type) {
    case 'cash':
      return 'Tiền mặt';
    case 'bank':
      return 'Ngân hàng';
    case 'ewallet':
      return 'Ví điện tử';
    case 'savings':
      return 'Tiết kiệm';
  }
}

export function WalletsPage({
  onNotify,
  onOpenNewTransaction,
}: WalletsPageProps) {
  const { state, addWallet, toggleWalletHidden } = useFinance();

  const [name, setName] = useState('');
  const [walletType, setWalletType] = useState<WalletType>('bank');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [color, setColor] = useState('#059669');
  const [error, setError] = useState('');

  const walletStats = useMemo(
    () =>
      state.wallets.map((wallet) => {
        const balance = computeWalletBalance(wallet, state.transactions);
        const txCount = state.transactions.filter(
          (tx) => tx.walletId === wallet.id || tx.toWalletId === wallet.id,
        ).length;
        return { wallet, balance, txCount };
      }),
    [state.wallets, state.transactions],
  );

  const totalAssets = walletStats.reduce((sum, item) => sum + item.balance, 0);

  const handleAddWallet = (event: React.FormEvent): void => {
    event.preventDefault();
    const trimmed = name.trim();
    const numericBalance = Number(openingBalance);

    if (trimmed.length < 2) {
      setError('Tên ví phải có ít nhất 2 ký tự.');
      return;
    }
    if (Number.isNaN(numericBalance) || numericBalance < 0) {
      setError('Số dư ban đầu phải lớn hơn hoặc bằng 0.');
      return;
    }

    addWallet({
      name: trimmed,
      type: walletType,
      openingBalance: Math.round(numericBalance),
      currency: 'VND',
      color,
      isHidden: false,
    });
    setName('');
    setOpeningBalance('0');
    setError('');
    onNotify(`Đã tạo ví "${trimmed}" thành công.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Quản lý ví & Nguồn tiền
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Theo dõi số dư thực tế từng ví và chuyển tiền nội bộ không tính trùng vào thu/chi
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            Chuyển tiền giữa ví
          </button>
          <Link
            to="/"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ← Về tổng quan
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-brand-200 bg-brand-700 p-5 text-white shadow-sm">
        <p className="text-xs font-medium text-brand-100">
          Tổng tài sản trên tất cả ví
        </p>
        <p className="mt-1 text-3xl font-extrabold">
          {formatMoney(totalAssets, state.hideBalances)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {walletStats.map(({ wallet, balance, txCount }) => (
          <article
            key={wallet.id}
            className={`rounded-2xl border bg-white p-5 shadow-sm transition-opacity ${
              wallet.isHidden
                ? 'border-slate-200 opacity-65'
                : 'border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: wallet.color }}
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {wallet.name}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {getWalletTypeLabel(wallet.type)} · {txCount} giao dịch
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  toggleWalletHidden(wallet.id);
                  onNotify(
                    wallet.isHidden
                      ? `Đã hiện lại ví "${wallet.name}".`
                      : `Đã ẩn ví "${wallet.name}" khỏi danh sách nhập nhanh.`,
                  );
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {wallet.isHidden ? 'Hiện ví' : 'Ẩn ví'}
              </button>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-600">Số dư hiện tại</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {formatMoney(balance, state.hideBalances)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Số dư ban đầu: {formatMoney(wallet.openingBalance, state.hideBalances)}
              </p>
            </div>
          </article>
        ))}
      </div>

      <section
        aria-label="Thêm ví mới"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900">Thêm ví mới</h2>
        <form
          onSubmit={handleAddWallet}
          className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label
              htmlFor="wallet-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Tên ví <span className="text-rose-700">*</span>
            </label>
            <input
              id="wallet-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Techcombank, ZaloPay"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label
              htmlFor="wallet-type"
              className="block text-xs font-semibold text-slate-700"
            >
              Loại ví
            </label>
            <select
              id="wallet-type"
              value={walletType}
              onChange={(e) => setWalletType(e.target.value as WalletType)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="bank">Ngân hàng</option>
              <option value="cash">Tiền mặt</option>
              <option value="ewallet">Ví điện tử</option>
              <option value="savings">Ví tiết kiệm</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="wallet-balance"
              className="block text-xs font-semibold text-slate-700"
            >
              Số dư ban đầu (VNĐ)
            </label>
            <input
              id="wallet-balance"
              type="number"
              min={0}
              step={10000}
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div className="flex items-end gap-3">
            <div>
              <label
                htmlFor="wallet-color"
                className="block text-xs font-semibold text-slate-700"
              >
                Màu thẻ
              </label>
              <input
                id="wallet-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="mt-1 h-10 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              />
            </div>
            <button
              type="submit"
              className="h-10 flex-1 rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              Tạo ví
            </button>
          </div>
        </form>
        {error && <p className="mt-2 text-xs font-medium text-rose-700">{error}</p>}
      </section>
    </div>
  );
}
