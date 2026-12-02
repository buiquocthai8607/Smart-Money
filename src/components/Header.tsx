import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoUrl from '../assets/smart-money-logo.svg';
import avatarUrl from '../assets/user-avatar.svg';
import { useAuth } from '../context/authContextDef';
import { useFinance } from '../context/financeContextDef';

interface HeaderProps {
  onOpenNewTransaction: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Tổng quan' },
  { to: '/wallets', label: 'Ví tiền' },
  { to: '/budgets', label: 'Ngân sách & Mục tiêu' },
  { to: '/reports', label: 'Báo cáo' },
  { to: '/profile', label: 'Hồ sơ' },
];

export function Header({ onOpenNewTransaction }: HeaderProps) {
  const { pathname } = useLocation();
  const { currentUser, logout } = useAuth();
  const { state, toggleHideBalances } = useFinance();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <img
              src={logoUrl}
              alt="Logo SMART MONEY - Quản lý thu chi cá nhân"
              className="h-9 w-9 shrink-0 rounded-lg"
            />
            <div>
              <span className="block text-base font-bold tracking-tight text-slate-900">
                SMART MONEY
              </span>
              <span className="block text-xs text-slate-600">
                Quản lý thu chi cá nhân
              </span>
            </div>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-brand-50 text-brand-800'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleHideBalances}
            aria-label={
              state.hideBalances ? 'Hiện số dư tài khoản' : 'Ẩn số dư tài khoản'
            }
            aria-pressed={state.hideBalances}
            title={state.hideBalances ? 'Hiện số dư' : 'Ẩn số dư nơi công cộng'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            {state.hideBalances ? (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              aria-hidden="true"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span className="hidden sm:inline">Thêm giao dịch</span>
            <span className="sm:hidden">Thêm</span>
          </button>

          {currentUser && (
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                <img
                  src={avatarUrl}
                  alt={`Ảnh đại diện của ${currentUser.fullName}`}
                  className="h-8 w-8 rounded-full border border-brand-200"
                />
                <span className="max-w-[9rem] truncate text-xs font-semibold text-slate-800">
                  {currentUser.fullName}
                </span>
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Đăng xuất tài khoản"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                Đăng xuất
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-600 lg:hidden"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              {mobileMenuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M3 12h18M3 6h18M3 18h18" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? 'bg-brand-50 text-brand-800'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {currentUser && (
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="truncate text-xs font-medium text-slate-600">
                  {currentUser.fullName} ({currentUser.email})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                >
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
