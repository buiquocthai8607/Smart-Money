import { useState } from 'react';
import bgUrl from '../assets/smart-money-bg.jpg';
import logoUrl from '../assets/smart-money-logo.jpg';
import { useAuth } from '../context/authContextDef';
import type { ExtraIncomeItem } from '../types';
import { formatCurrency } from '../utils';

const OCCUPATION_PRESETS = [
  'Sinh viên',
  'Nhân viên văn phòng',
  'Kỹ sư / IT',
  'Freelancer',
  'Kinh doanh tự do',
];

export function OnboardingPage() {
  const { currentUser, completeOnboarding, logout } = useAuth();

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [age, setAge] = useState('21');
  const [occupation, setOccupation] = useState('Sinh viên');
  const [estimatedSalary, setEstimatedSalary] = useState('5000000');
  const [salaryReceivedThisMonth, setSalaryReceivedThisMonth] = useState<boolean | null>(
    true,
  );
  const [extraIncomes, setExtraIncomes] = useState<ExtraIncomeItem[]>([]);
  const [error, setError] = useState('');

  const parsedSalary = Number(estimatedSalary) || 0;
  const totalExtra = extraIncomes.reduce((sum, item) => sum + item.amount, 0);
  const totalMonthlyIncome = parsedSalary + totalExtra;

  const handleAddExtra = (): void => {
    setExtraIncomes((prev) => [
      ...prev,
      {
        id: `extra-${Date.now()}-${prev.length}`,
        name: '',
        amount: 0,
        receivedThisMonth: false,
      },
    ]);
  };

  const handleUpdateExtra = (
    id: string,
    patch: Partial<ExtraIncomeItem>,
  ): void => {
    setExtraIncomes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleRemoveExtra = (id: string): void => {
    setExtraIncomes((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (event: React.FormEvent): void => {
    event.preventDefault();
    setError('');

    const parsedAge = Number(age);
    if (fullName.trim().length < 2) {
      setError('Vui lòng nhập họ và tên từ 2 ký tự trở lên.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 12 || parsedAge > 100) {
      setError('Tuổi hợp lệ từ 12 đến 100.');
      return;
    }
    if (occupation.trim().length < 2) {
      setError('Vui lòng chọn hoặc nhập nghề nghiệp của bạn.');
      return;
    }
    if (Number.isNaN(parsedSalary) || parsedSalary < 0) {
      setError('Lương ước tính phải là số lớn hơn hoặc bằng 0.');
      return;
    }
    if (salaryReceivedThisMonth === null) {
      setError('Vui lòng chọn Đã nhận hoặc Chưa nhận lương tháng này.');
      return;
    }

    const cleanExtras = extraIncomes.filter(
      (item) => item.name.trim().length > 0 && item.amount > 0,
    );

    const res = completeOnboarding({
      fullName,
      age: Math.round(parsedAge),
      occupation,
      estimatedSalary: Math.round(parsedSalary),
      salaryReceivedThisMonth,
      extraIncomes: cleanExtras,
    });

    if (!res.ok) {
      setError(res.error ?? 'Không thể lưu thiết lập tài chính.');
    }
  };

  return (
    <div
      className="min-h-screen bg-emerald-50 bg-cover bg-center px-4 py-8 sm:px-6"
      style={{ backgroundImage: `url(${bgUrl})` }}
    >
      <div className="mx-auto max-w-3xl rounded-3xl border border-white/80 bg-white/95 p-6 shadow-2xl backdrop-blur-md sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-3.5">
            <img
              src={logoUrl}
              alt="Logo mới SMART MONEY"
              className="h-12 w-12 rounded-2xl border border-brand-100 object-cover shadow-sm"
            />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                Thiết lập hồ sơ tài chính ban đầu
              </h1>
              <p className="text-xs text-slate-600 sm:text-sm">
                Cung cấp vài thông tin cơ bản để SMART MONEY tự động dựng Dashboard tháng cho bạn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Đổi tài khoản
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
          <section aria-label="Thông tin cá nhân" className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-brand-800">
              1. Thông tin cá nhân
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="onb-name"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Họ và tên <span className="text-rose-700">*</span>
                </label>
                <input
                  id="onb-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>

              <div>
                <label
                  htmlFor="onb-age"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Tuổi <span className="text-rose-700">*</span>
                </label>
                <input
                  id="onb-age"
                  type="number"
                  min={12}
                  max={100}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="onb-job"
                className="block text-sm font-semibold text-slate-800"
              >
                Nghề nghiệp <span className="text-rose-700">*</span>
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {OCCUPATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setOccupation(preset)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      occupation === preset
                        ? 'border-brand-600 bg-brand-700 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                id="onb-job"
                type="text"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="Hoặc tự nhập nghề nghiệp của bạn..."
                className="mt-2.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </section>

          <section
            aria-label="Lương và trạng thái nhận lương tháng này"
            className="space-y-4 border-t border-slate-100 pt-6"
          >
            <h2 className="text-sm font-bold uppercase tracking-wide text-brand-800">
              2. Lương / Thu nhập chính ước tính
            </h2>

            <div>
              <label
                htmlFor="onb-salary"
                className="block text-sm font-semibold text-slate-800"
              >
                Mức lương hoặc trợ cấp ước tính mỗi tháng (VNĐ)
              </label>
              <input
                id="onb-salary"
                type="number"
                min={0}
                step={100000}
                value={estimatedSalary}
                onChange={(e) => setEstimatedSalary(e.target.value)}
                placeholder="Ví dụ: 8000000"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
              <p className="mt-1 text-xs font-semibold text-brand-700 tabular-nums">
                Hiển thị: {formatCurrency(parsedSalary)}
              </p>
            </div>

            <div>
              <p className="block text-sm font-semibold text-slate-800">
                Bạn đã nhận lương tháng này chưa? <span className="text-rose-700">*</span>
              </p>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                    salaryReceivedThisMonth === true
                      ? 'border-brand-600 bg-brand-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={salaryReceivedThisMonth === true}
                    onChange={() => setSalaryReceivedThisMonth(true)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
                  />
                  <div>
                    <span className="block text-sm font-bold text-slate-900">
                      Đã nhận lương tháng này
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-600">
                      Tự động cộng ngay vào tài khoản ngân hàng & tổng thu tháng
                    </span>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                    salaryReceivedThisMonth === false
                      ? 'border-amber-600 bg-amber-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={salaryReceivedThisMonth === false}
                    onChange={() => setSalaryReceivedThisMonth(false)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-700 focus:ring-amber-600"
                  />
                  <div>
                    <span className="block text-sm font-bold text-slate-900">
                      Chưa nhận lương tháng này
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-600">
                      Lưu làm thu nhập dự kiến, bấm nhận lương sau trên Dashboard
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </section>

          <section
            aria-label="Các khoản thu nhập phụ"
            className="space-y-3 border-t border-slate-100 pt-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-brand-800">
                  3. Khoản thu nhập phụ (tùy chọn)
                </h2>
                <p className="text-xs text-slate-600">
                  Ví dụ: làm thêm, freelance, trợ cấp, bán hàng online...
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddExtra}
                className="rounded-xl border border-brand-300 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-800 hover:bg-brand-100"
              >
                + Thêm thu nhập phụ
              </button>
            </div>

            {extraIncomes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600">
                Chưa có khoản thu nhập phụ nào. Bạn có thể bấm &ldquo;+ Thêm thu nhập phụ&rdquo; hoặc bỏ qua bước này.
              </p>
            ) : (
              <div className="space-y-3">
                {extraIncomes.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      aria-label={`Tên khoản thu nhập phụ ${idx + 1}`}
                      placeholder="Tên nguồn thu (vd: Freelance)"
                      value={item.name}
                      onChange={(e) =>
                        handleUpdateExtra(item.id, { name: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 sm:col-span-5"
                    />
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      aria-label={`Số tiền khoản thu nhập phụ ${idx + 1}`}
                      placeholder="Số tiền (VNĐ)"
                      value={item.amount || ''}
                      onChange={(e) =>
                        handleUpdateExtra(item.id, {
                          amount: Number(e.target.value) || 0,
                        })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 sm:col-span-3"
                    />
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 sm:col-span-3">
                      <input
                        type="checkbox"
                        checked={item.receivedThisMonth}
                        onChange={(e) =>
                          handleUpdateExtra(item.id, {
                            receivedThisMonth: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-brand-700"
                      />
                      <span>Đã nhận tháng này</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveExtra(item.id)}
                      aria-label={`Xóa khoản thu nhập phụ ${idx + 1}`}
                      className="justify-self-end rounded-lg p-2 text-rose-700 hover:bg-rose-100 sm:col-span-1"
                    >
                      <svg
                        className="h-4 w-4"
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
                ))}
              </div>
            )}
          </section>

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-950">
            <p className="font-bold tabular-nums">
              Tổng thu nhập dự kiến tháng: {formatCurrency(totalMonthlyIncome)}
            </p>
            <p className="mt-1 text-xs text-brand-800">
              Hệ thống sẽ tự động tạo sẵn 3 ví tiền và gợi ý hạn mức ngân sách tháng theo tỷ lệ hợp lý để Dashboard sẵn sàng ngay.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-brand-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
          >
            Hoàn tất & Mở Dashboard của tôi →
          </button>
        </form>
      </div>
    </div>
  );
}
