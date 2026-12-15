import { useState } from 'react';
import bgUrl from '../assets/smart-money-bg.jpg';
import logoUrl from '../assets/smart-money-logo.jpg';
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
    <div
      className="relative flex min-h-screen flex-col items-center justify-center bg-emerald-50 bg-cover bg-center px-4 py-8 sm:px-6"
      style={{ backgroundImage: `url(${bgUrl})` }}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-emerald-950/10 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <main className="relative z-10 w-full max-w-md rounded-3xl border border-white/80 bg-white/95 p-6 shadow-2xl backdrop-blur-md sm:p-8">
        <div className="flex flex-col items-center text-center">
          <img
            src={logoUrl}
            alt="Logo SMART MONEY - Quản lý thu chi cá nhân"
            className="h-16 w-16 rounded-2xl border border-brand-100 object-cover shadow-md"
          />
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
            SMART MONEY
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý thu chi cá nhân thông minh & trực quan
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chọn đăng nhập hoặc đăng ký"
          className="mt-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1"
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
            Đăng ký
          </button>
        </div>

        <form
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          className="mt-5 space-y-4"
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
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-semibold text-slate-800"
            >
              Email <span className="text-rose-700">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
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
                  {strength.label}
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-14 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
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
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/90 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={includeSampleData}
                  onChange={(e) => setIncludeSampleData(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                />
                <span>
                  Nạp sẵn dữ liệu mẫu để xem thử nhanh (nếu bỏ chọn, bạn sẽ tự thiết lập thu nhập và ví từ đầu).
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
                ? 'Đăng nhập'
                : 'Tạo tài khoản mới'}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => {
              void loginAsDemo();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-300 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-800 hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            <span>Dùng thử nhanh với Tài khoản Demo</span>
          </button>
        </div>
      </main>
    </div>
  );
}
