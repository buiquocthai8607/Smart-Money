import { useState } from 'react';
import {
  formatMoney,
  type CategoryBreakdownItem,
  type MonthlySeriesPoint,
} from '../financeHelpers';

interface SpendingChartsProps {
  monthlySeries: MonthlySeriesPoint[];
  expenseBreakdown: CategoryBreakdownItem[];
  hideBalances: boolean;
  periodLabel: string;
}

export function SpendingCharts({
  monthlySeries,
  expenseBreakdown,
  hideBalances,
  periodLabel,
}: SpendingChartsProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [activeSliceId, setActiveSliceId] = useState<string | null>(null);

  const maxBarValue = Math.max(
    1000000,
    ...monthlySeries.flatMap((m) => [m.income, m.expense]),
  );

  const totalExpense = expenseBreakdown.reduce((sum, item) => sum + item.amount, 0);
  const activeSlice =
    expenseBreakdown.find((item) => item.categoryId === activeSliceId) ?? null;

  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  const sliceOffsets = expenseBreakdown.reduce<
    Array<{ item: CategoryBreakdownItem; dashLength: number; offset: number }>
  >((acc, item) => {
    const prev = acc[acc.length - 1];
    const prevEnd = prev ? prev.offset + prev.dashLength : 0;
    const ratio = totalExpense > 0 ? item.amount / totalExpense : 0;
    const dashLength = ratio * circumference;
    acc.push({
      item,
      dashLength,
      offset: prevEnd,
    });
    return acc;
  }, []);

  const hoveredPoint =
    monthlySeries.find((m) => m.monthKey === hoveredMonth) ?? null;

  return (
    <section
      aria-label="Biểu đồ thống kê thu chi"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Biểu đồ thu và chi theo tháng
            </h2>
            <p className="text-xs text-slate-600">
              Di chuột hoặc chọn cột để xem chi tiết từng tháng
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-700">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-brand-600" aria-hidden="true" />
              Khoản thu
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-amber-500" aria-hidden="true" />
              Khoản chi
            </span>
          </div>
        </div>

        <div className="mt-4 min-h-[2.25rem]">
          {hoveredPoint ? (
            <div className="inline-flex flex-wrap items-center gap-3 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-900">
              <span>{hoveredPoint.label}:</span>
              <span>Thu {formatMoney(hoveredPoint.income, hideBalances)}</span>
              <span>Chi {formatMoney(hoveredPoint.expense, hideBalances)}</span>
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              Đang hiển thị {monthlySeries.length} kỳ gần nhất
            </p>
          )}
        </div>

        <div className="mt-2 overflow-x-auto">
          {monthlySeries.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-600">
              Chưa có dữ liệu thu chi để vẽ biểu đồ cột. Hãy bấm &ldquo;+ Thêm giao dịch&rdquo; để bắt đầu.
            </div>
          ) : (
            <svg
              viewBox="0 0 540 220"
              role="img"
              aria-label="Biểu đồ cột so sánh tổng thu và tổng chi các tháng gần đây"
              className="h-56 w-full min-w-[360px]"
            >
            <title>Biểu đồ thu chi theo tháng</title>
            {[0.25, 0.5, 0.75, 1].map((step) => {
              const y = 180 - step * 145;
              const labelValue = Math.round((maxBarValue * step) / 1000000);
              return (
                <g key={step}>
                  <line
                    x1="44"
                    y1={y}
                    x2="525"
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray="4 4"
                  />
                  <text
                    x="38"
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#475569"
                  >
                    {labelValue}M
                  </text>
                </g>
              );
            })}

            <line x1="44" y1="180" x2="525" y2="180" stroke="#94A3B8" strokeWidth="1.5" />

            {monthlySeries.map((point, index) => {
              const slotWidth = 470 / Math.max(1, monthlySeries.length);
              const centerX = 50 + index * slotWidth + slotWidth / 2;
              const barWidth = Math.min(24, slotWidth * 0.28);
              const incomeH = (point.income / maxBarValue) * 145;
              const expenseH = (point.expense / maxBarValue) * 145;
              const isSelected = hoveredMonth === point.monthKey;

              return (
                <g
                  key={point.monthKey}
                  tabIndex={0}
                  role="button"
                  aria-label={`${point.label}: Thu ${formatMoney(point.income, hideBalances)}, Chi ${formatMoney(point.expense, hideBalances)}`}
                  onMouseEnter={() => setHoveredMonth(point.monthKey)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  onFocus={() => setHoveredMonth(point.monthKey)}
                  onBlur={() => setHoveredMonth(null)}
                  className="cursor-pointer focus:outline-none"
                >
                  {isSelected && (
                    <rect
                      x={centerX - barWidth - 6}
                      y="24"
                      width={barWidth * 2 + 16}
                      height="156"
                      rx="6"
                      fill="#ECFDF5"
                    />
                  )}
                  <rect
                    x={centerX - barWidth - 2}
                    y={180 - incomeH}
                    width={barWidth}
                    height={Math.max(2, incomeH)}
                    rx="4"
                    fill="#059669"
                  />
                  <rect
                    x={centerX + 2}
                    y={180 - expenseH}
                    width={barWidth}
                    height={Math.max(2, expenseH)}
                    rx="4"
                    fill="#F59E0B"
                  />
                  <text
                    x={centerX}
                    y="198"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isSelected ? '700' : '500'}
                    fill="#334155"
                  >
                    {point.label}
                  </text>
                </g>
              );
            })}
            </svg>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
        <h2 className="text-base font-bold text-slate-900">
          Cơ cấu chi tiêu ({periodLabel})
        </h2>
        <p className="text-xs text-slate-600">
          Phân bổ tỷ trọng theo từng danh mục chi
        </p>

        {expenseBreakdown.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-600">
            Chưa có khoản chi nào trong kỳ đã chọn.
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <div className="relative shrink-0">
              <svg
                viewBox="0 0 180 180"
                role="img"
                aria-label={`Biểu đồ tròn cơ cấu chi tiêu tổng ${formatMoney(totalExpense, hideBalances)}`}
                className="h-44 w-44"
              >
                <title>Cơ cấu chi tiêu theo danh mục</title>
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="22"
                />
                <g transform="rotate(-90 90 90)">
                  {sliceOffsets.map(({ item, dashLength, offset }) => {
                    const isFocused = activeSliceId === item.categoryId;
                    return (
                      <circle
                        key={item.categoryId}
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke={item.color}
                        strokeWidth={isFocused ? 26 : 22}
                        strokeDasharray={`${dashLength} ${circumference}`}
                        strokeDashoffset={-offset}
                        tabIndex={0}
                        role="button"
                        aria-label={`${item.name}: ${item.percent}% (${formatMoney(item.amount, hideBalances)})`}
                        onMouseEnter={() => setActiveSliceId(item.categoryId)}
                        onMouseLeave={() => setActiveSliceId(null)}
                        onFocus={() => setActiveSliceId(item.categoryId)}
                        onBlur={() => setActiveSliceId(null)}
                        className="cursor-pointer transition-all focus:outline-none"
                      />
                    );
                  })}
                </g>
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <span className="text-[11px] font-medium text-slate-600">
                  {activeSlice ? activeSlice.name : 'Tổng chi'}
                </span>
                <span className="mt-0.5 text-xs font-bold text-slate-900">
                  {activeSlice
                    ? `${activeSlice.percent}%`
                    : formatMoney(totalExpense, hideBalances)}
                </span>
              </div>
            </div>

            <ul className="w-full space-y-2">
              {expenseBreakdown.slice(0, 6).map((item) => (
                <li key={item.categoryId}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveSliceId(item.categoryId)}
                    onMouseLeave={() => setActiveSliceId(null)}
                    onFocus={() => setActiveSliceId(item.categoryId)}
                    onBlur={() => setActiveSliceId(null)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors ${
                      activeSliceId === item.categoryId
                        ? 'bg-slate-100'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate font-medium text-slate-800">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-slate-900">
                      {item.percent}% · {formatMoney(item.amount, hideBalances)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
