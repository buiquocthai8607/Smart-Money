import { formatMonthLabel, type MonthlyCoachSummary } from '../financeHelpers';

interface MonthlyCoachCardProps {
  summary: MonthlyCoachSummary;
}

export function MonthlyCoachCard({ summary }: MonthlyCoachCardProps) {
  const badgeStyles: Record<MonthlyCoachSummary['badgeTone'], string> = {
    excellent: 'bg-brand-100 text-brand-900 border-brand-200',
    balanced: 'bg-sky-50 text-sky-900 border-sky-200',
    warning: 'bg-amber-100 text-amber-900 border-amber-200',
    danger: 'bg-rose-100 text-rose-900 border-rose-200',
  };

  return (
    <section
      aria-label="Nhận xét và lời khuyên tài chính theo tháng"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Đánh giá & Lời khuyên tài chính ({formatMonthLabel(summary.monthKey)})
          </h2>
          <p className="text-xs text-slate-600">
            Tự động phân tích thu nhập, chi tiêu và mức độ bám sát ngân sách của bạn
          </p>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-bold ${badgeStyles[summary.badgeTone]}`}
        >
          {summary.badgeLabel}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {summary.items.map((item, idx) => {
          const isPraise = item.kind === 'praise';
          return (
            <div
              key={`${item.kind}-${idx}`}
              className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                isPraise
                  ? 'border-brand-200 bg-brand-50/70'
                  : 'border-amber-200 bg-amber-50/70'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  isPraise
                    ? 'bg-brand-700 text-white'
                    : 'bg-amber-700 text-white'
                }`}
                aria-hidden="true"
              >
                {isPraise ? (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                ) : (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                )}
              </span>
              <div className="min-w-0">
                <p
                  className={`text-sm font-bold ${
                    isPraise ? 'text-brand-900' : 'text-amber-950'
                  }`}
                >
                  {item.title}
                </p>
                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    isPraise ? 'text-brand-800' : 'text-amber-900'
                  }`}
                >
                  {item.detail}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
