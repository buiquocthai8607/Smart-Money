import { useState } from 'react';
import logoUrl from '../assets/smart-money-logo.jpg';
import { DEMO_EMAIL, DEMO_PASSWORD_DEFAULT } from '../authHelpers';
import { useAuth } from '../context/authContextDef';
import { validateEmail } from '../utils';

function getPasswordStrength(password: string): {
  label: string;
  colorClass: string;
} {
  if (password.length === 0) {
    return { label: '', colorClass: '' };
  }
  const hasLetters = /[a-zA-Z]/.test(password);
  const hasDigits = /\d/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);

  if (password.length >= 8 && hasLetters && hasDigits && hasSpecial) {
    return { label: 'Mạnh', colorClass: 'text-brand-700' };
  }
  if (password.length >= 6 && hasLetters && hasDigits) {
    return { label: 'Trung bình', colorClass: 'text-amber-700' };
  }
  return { label: 'Yếu (nên gồm chữ và số)', colorClass: 'text-rose-700' };
}

export function AuthPage() {
  const { login, register, loginAsDemo } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [includeSampleData, setIncludeSampleData] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (nextMode: 'login' | 'register'): void => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setError('');

    if (mode === 'login') {
      if (!validateEmail(email)) {
        setError('Vui lòng nhập email hợp lệ.');
        return;
      }
      if (!password) {
        setError('Vui lòng nhập mật khẩu.');
        return;
      }
      setIsSubmitting(true);
      const res = await login({ email, password });
      setIsSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? 'Đăng nhập thất bại.');
      }
      return;
    }

    if (fullName.trim().length < 2) {
      setError('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Địa chỉ email chưa đúng định dạng.');
      return;
    }
    if (password.length < 6) {
      setError('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsSubmitting(true);
    const res = await register({
      fullName,
      email,
      password,
      includeSampleData,
    });
    setIsSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Đăng ký thất bại.');
    }
  };

  const strength = getPasswordStrength(password);

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12">
        <section className="flex flex-col justify-between bg-brand-700 p-8 text-white lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={logoUrl}
                alt="Logo SMART MONEY - Quản lý thu chi cá nhân"
                className="h-12 w-12 rounded-2xl border border-white/30 bg-white object-cover shadow-sm"
              />
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">
                  SMART MONEY
                </h1>
                <p className="text-xs text-brand-100">
                  Quản lý thu chi cá nhân thông minh
                </p>
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-extrabold leading-snug">
              Tài khoản riêng biệt, làm chủ tài chính của chính bạn
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-100">
              Mỗi người dùng đăng ký sở hữu không gian dữ liệu độc lập: tự quản lý ví tiền, ghi chép thu chi, đặt ngân sách, mục tiêu tiết kiệm và xuất báo cáo riêng.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-brand-50">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-200" aria-hidden="true" />
                <span>Dữ liệu tách biệt hoàn toàn theo từng tài khoản đăng nhập.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-200" aria-hidden="true" />
                <span>Biểu đồ thống kê trực quan & form ghi chép 3 bước có kiểm tra lỗi.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-200" aria-hidden="true" />
                <span>Mật khẩu được băm SHA-256 cục bộ trên trình duyệt.</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 rounded-2xl border border-white/20 bg-brand-800/60 p-4 text-xs text-brand-100">
            <p className="font-bold text-white">Tài khoản trải nghiệm mẫu:</p>
            <p className="mt-1">
              Email: <code className="font-semibold text-white">{DEMO_EMAIL}</code>
            </p>
            <p>
              Mật khẩu: <code className="font-semibold text-white">{DEMO_PASSWORD_DEFAULT}</code>
            </p>
          </div>
        </section>

        <section className="p-6 sm:p-10 lg:col-span-7">
          <div
            role="tablist"
            aria-label="Chọn đăng nhập hoặc đăng ký"
            className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`rounded-xl py-2.5 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-600 ${
                mode === 'login'
                  ? 'bg-white text-brand-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`rounded-xl py-2.5 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-600 ${
                mode === 'register'
                  ? 'bg-white text-brand-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đăng ký tài khoản mới
            </button>
          </div>

          <form
            onSubmit={(e) => {
              void handleSubmit(e);
            }}
            className="mt-6 space-y-4"
            noValidate
          >
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Họ và tên <span className="text-rose-700">*</span>
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Quốc Thái"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-semibold text-slate-800"
              >
                Địa chỉ Email <span className="text-rose-700">*</span>
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Mật khẩu <span className="text-rose-700">*</span>
                </label>
                {mode === 'register' && strength.label && (
                  <span className={`text-xs font-semibold ${strength.colorClass}`}>
                    Độ mạnh: {strength.label}
                  </span>
                )}
              </div>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-12 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                  className="absolute inset-y-0 right-2 flex items-center rounded-lg px-2 text-xs font-semibold text-slate-600 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
                >
                  {showPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="auth-confirm"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Xác nhận mật khẩu <span className="text-rose-700">*</span>
                  </label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={includeSampleData}
                    onChange={(e) => setIncludeSampleData(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                  />
                  <span>
                    Khởi tạo sẵn 28 giao dịch mẫu để xem thử biểu đồ ngay (nếu bỏ chọn, tài khoản mới sẽ bắt đầu với 3 ví mặc định có số dư 0 ₫ để bạn tự ghi chép từ đầu).
                  </span>
                </label>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-brand-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-brand-800 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
            >
              {isSubmitting
                ? 'Đang xử lý...'
                : mode === 'login'
                  ? 'Đăng nhập vào tài khoản'
                  : 'Tạo tài khoản & Bắt đầu quản lý'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={() => {
                void loginAsDemo();
              }}
              className="w-full rounded-xl border border-brand-300 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-800 hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              Dùng thử nhanh với Tài khoản Demo (có sẵn 28 giao dịch)
            </button>
            <p className="mt-2 text-center text-xs text-slate-600">
              Lưu ý: Phiên bản đồ án lưu dữ liệu riêng theo từng tài khoản trong{' '}
              <code>localStorage</code> của trình duyệt này.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
