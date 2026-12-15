import { Link } from 'react-router-dom';
import {
  formatMoney,
  formatShortDate,
  getTagLabel,
  getTypeLabel,
} from '../financeHelpers';
import type { Category, Transaction, Wallet } from '../types';
import { truncateText } from '../utils';
import { CategoryIcon } from './CategoryIcon';

interface TransactionCardProps {
  transaction: Transaction;
  category?: Category;
  wallet?: Wallet;
  toWallet?: Wallet;
  isUnusual: boolean;
  hideBalances: boolean;
}

export function TransactionCard({
  transaction,
  category,
  wallet,
  toWallet,
  isUnusual,
  hideBalances,
}: TransactionCardProps) {
  const amountPrefix =
    transaction.type === 'income'
      ? '+'
      : transaction.type === 'expense'
        ? '-'
        : '';

  const amountColor =
    transaction.type === 'income'
      ? 'text-brand-700'
      : transaction.type === 'expense'
        ? 'text-rose-700'
        : 'text-sky-700';

  const typeBadgeColor =
    transaction.type === 'income'
      ? 'bg-brand-50 text-brand-800 border-brand-200'
      : transaction.type === 'expense'
        ? 'bg-rose-50 text-rose-800 border-rose-200'
        : 'bg-sky-50 text-sky-800 border-sky-200';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CategoryIcon
              categoryId={transaction.categoryId}
              isTransfer={transaction.type === 'transfer'}
              color={
                transaction.type === 'transfer'
                  ? '#0284C7'
                  : category?.color ?? '#059669'
              }
            />
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeBadgeColor}`}
            >
              {getTypeLabel(transaction.type)}
            </span>
          </div>
          <time
            dateTime={transaction.date}
            className="text-xs font-medium text-slate-600 tabular-nums"
          >
            {formatShortDate(transaction.date)}
          </time>
        </div>

        <h3 className="mt-3 text-base font-bold text-slate-900">
          <Link
            to={`/item/${transaction.id}`}
            className="hover:text-brand-700 focus:outline-none focus:underline"
          >
            {truncateText(transaction.title, 46)}
          </Link>
        </h3>

        <p className="mt-1 min-h-[2.25rem] text-xs leading-relaxed text-slate-600">
          {truncateText(transaction.note || 'Không có ghi chú thêm', 75)}
        </p>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className={`text-lg font-extrabold tabular-nums ${amountColor}`}>
            {amountPrefix}
            {formatMoney(transaction.amount, hideBalances)}
          </span>
          {isUnusual && (
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
              Chi cao bất thường
            </span>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
              {transaction.type === 'transfer'
                ? `${wallet?.name ?? 'Ví'} → ${toWallet?.name ?? 'Ví'}`
                : category?.name ?? 'Danh mục'}
            </span>
            {transaction.type !== 'transfer' && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                {wallet?.name ?? 'Ví'}
              </span>
            )}
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
              {getTagLabel(transaction.tag)}
            </span>
          </div>

          <Link
            to={`/item/${transaction.id}`}
            className="font-semibold text-brand-700 hover:text-brand-800 hover:underline focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            Chi tiết →
          </Link>
        </div>
      </div>
    </article>
  );
}
