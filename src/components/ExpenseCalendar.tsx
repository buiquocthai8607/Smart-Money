import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatMoney,
  formatShortDate,
  formatVietnameseFullDate,
  getTypeLabel,
} from '../financeHelpers';
import type { Category, Transaction, Wallet } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseCalendarProps {
  transactions: Transaction[];
  categories: Category[];
  wallets: Wallet[];
  hideBalances: boolean;
  onAddForDate: (isoDate: string) => void;
}

interface CalendarCell {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

const WEEKDAY_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const dateObj = new Date(year, monthIndex, day);
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: CalendarCell[] = [];
  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const d = new Date(year, monthIndex, -i);
    cells.push({
      isoDate: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
      dayNumber: d.getDate(),
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      isoDate: toIsoDate(year, monthIndex, day),
      dayNumber: day,
      inCurrentMonth: true,
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const d = new Date(year, monthIndex + 1, nextDay);
    cells.push({
      isoDate: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
      dayNumber: d.getDate(),
      inCurrentMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

export function ExpenseCalendar({
  transactions,
  categories,
  wallets,
  hideBalances,
  onAddForDate,
}: ExpenseCalendarProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const latestTxDate = transactions[0]?.date ?? todayIso;

  const initialDate = transactions.some((t) => t.date === todayIso)
    ? todayIso
    : latestTxDate;

  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [viewYear, setViewYear] = useState<number>(() =>
    Number(initialDate.slice(0, 4)),
  );
  const [viewMonthIndex, setViewMonthIndex] = useState<number>(
    () => Number(initialDate.slice(5, 7)) - 1,
  );

  const cells = useMemo(
    () => buildMonthGrid(viewYear, viewMonthIndex),
    [viewYear, viewMonthIndex],
  );

  const txByDate = useMemo(() => {
    const map = new Map<
      string,
      {
        items: Transaction[];
        hasIncome: boolean;
        hasExpense: boolean;
        hasTransfer: boolean;
        incomeTotal: number;
        expenseTotal: number;
      }
    >();

    for (const tx of transactions) {
      const entry = map.get(tx.date) ?? {
        items: [],
        hasIncome: false,
        hasExpense: false,
        hasTransfer: false,
        incomeTotal: 0,
        expenseTotal: 0,
      };
      entry.items.push(tx);
      if (tx.type === 'income') {
        entry.hasIncome = true;
        entry.incomeTotal += tx.amount;
      } else if (tx.type === 'expense') {
        entry.hasExpense = true;
        entry.expenseTotal += tx.amount;
      } else {
        entry.hasTransfer = true;
      }
      map.set(tx.date, entry);
    }
    return map;
  }, [transactions]);

  const selectedDayData = txByDate.get(selectedDate);
  const selectedDayItems = selectedDayData?.items ?? [];

  const goPrevMonth = (): void => {
    if (viewMonthIndex === 0) {
      setViewYear((y) => y - 1);
      setViewMonthIndex(11);
    } else {
      setViewMonthIndex((m) => m - 1);
    }
  };

  const goNextMonth = (): void => {
    if (viewMonthIndex === 11) {
      setViewYear((y) => y + 1);
      setViewMonthIndex(0);
    } else {
      setViewMonthIndex((m) => m + 1);
    }
  };

  const jumpToToday = (): void => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonthIndex(now.getMonth());
    setSelectedDate(toIsoDate(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  const handleSelectCell = (cell: CalendarCell): void => {
    setSelectedDate(cell.isoDate);
    if (!cell.inCurrentMonth) {
      setViewYear(Number(cell.isoDate.slice(0, 4)));
      setViewMonthIndex(Number(cell.isoDate.slice(5, 7)) - 1);
    }
  };

  return (
    <section
      aria-label="Lịch theo dõi thu chi theo ngày"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Lịch thu chi theo ngày
              </h2>
              <p className="text-xs font-medium text-brand-700">
                {formatVietnameseFullDate(selectedDate)}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={jumpToToday}
                className="min-h-[36px] rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Tháng trước"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <span className="min-w-[7.5rem] text-center text-sm font-bold text-slate-900 tabular-nums">
                Tháng {viewMonthIndex + 1}, {viewYear}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Tháng sau"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_HEADERS.map((label) => (
              <div
                key={label}
                className="py-1.5 text-xs font-bold text-slate-600"
              >
                {label}
              </div>
            ))}

            {cells.map((cell) => {
              const info = txByDate.get(cell.isoDate);
              const isSelected = cell.isoDate === selectedDate;
              const isToday = cell.isoDate === todayIso;
              const txCount = info?.items.length ?? 0;

              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  onClick={() => handleSelectCell(cell)}
                  aria-pressed={isSelected}
                  aria-label={`Ngày ${formatShortDate(cell.isoDate)}${
                    txCount > 0 ? `, có ${txCount} giao dịch` : ', chưa có giao dịch'
                  }`}
                  className={`relative flex min-h-[44px] flex-col items-center justify-center rounded-xl text-sm transition-colors ${
                    isSelected
                      ? 'bg-brand-700 font-bold text-white shadow-sm'
                      : isToday
                        ? 'bg-brand-50 font-bold text-brand-800 ring-1 ring-brand-500 hover:bg-brand-100'
                        : cell.inCurrentMonth
                          ? 'font-medium text-slate-800 hover:bg-slate-100'
                          : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <span className="tabular-nums">{cell.dayNumber}</span>
                  {info && (
                    <span className="mt-0.5 flex items-center gap-0.5" aria-hidden="true">
                      {info.hasIncome && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-emerald-200' : 'bg-brand-600'
                          }`}
                        />
                      )}
                      {info.hasExpense && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-rose-200' : 'bg-rose-600'
                          }`}
                        />
                      )}
                      {info.hasTransfer && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-sky-200' : 'bg-sky-600'
                          }`}
                        />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />
              Có khoản thu
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-600" aria-hidden="true" />
              Có khoản chi
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-600" aria-hidden="true" />
              Chuyển ví
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Chi tiêu & Thu nhập ngày {formatShortDate(selectedDate)}
                </h3>
                <p className="text-xs text-slate-600 tabular-nums">
                  {selectedDayItems.length === 0
                    ? 'Không có giao dịch nào trong ngày này'
                    : `${selectedDayItems.length} giao dịch · Thu +${formatMoney(
                        selectedDayData?.incomeTotal ?? 0,
                        hideBalances,
                      )} · Chi -${formatMoney(
                        selectedDayData?.expenseTotal ?? 0,
                        hideBalances,
                      )}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddForDate(selectedDate)}
                className="min-h-[38px] rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
              >
                + Thêm ngày này
              </button>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Ngày {formatShortDate(selectedDate)} chưa có khoản thu/chi nào
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Chọn một ngày có dấu chấm màu trên lịch hoặc bấm &ldquo;+ Thêm ngày này&rdquo; để ghi chép nhanh.
                </p>
              </div>
            ) : (
              <ul className="mt-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {selectedDayItems.map((tx) => {
                  const cat = categories.find((c) => c.id === tx.categoryId);
                  const wallet = wallets.find((w) => w.id === tx.walletId);
                  const isIncome = tx.type === 'income';
                  const isExpense = tx.type === 'expense';
                  return (
                    <li key={tx.id}>
                      <Link
                        to={`/item/${tx.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CategoryIcon
                            categoryId={tx.categoryId}
                            isTransfer={tx.type === 'transfer'}
                            color={
                              tx.type === 'transfer'
                                ? '#0284C7'
                                : cat?.color ?? '#059669'
                            }
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {tx.title}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-600">
                              {tx.type === 'transfer'
                                ? getTypeLabel(tx.type)
                                : cat?.name ?? 'Danh mục'}{' '}
                              · {wallet?.name ?? 'Ví'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-extrabold tabular-nums ${
                            isIncome
                              ? 'text-brand-700'
                              : isExpense
                                ? 'text-rose-700'
                                : 'text-sky-700'
                          }`}
                        >
                          {isIncome ? '+' : isExpense ? '-' : ''}
                          {formatMoney(tx.amount, hideBalances)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
