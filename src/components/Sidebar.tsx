import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoUrl from '../assets/smart-money-logo.jpg';
import avatarUrl from '../assets/user-avatar.svg';
import { useAuth } from '../context/authContextDef';
import { useFinance } from '../context/financeContextDef';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface AppNavigationProps {
  onOpenNewTransaction: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: 'dashboard' | 'wallets' | 'budgets' | 'profile';
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/wallets', label: 'Ví tiền', icon: 'wallets' },
  { to: '/budgets', label: 'Ngân sách & Mục tiêu', icon: 'budgets' },
  { to: '/profile', label: 'Hồ sơ & Thu nhập', icon: 'profile' },
];

function NavIcon({ icon }: { icon: NavItem['icon'] }) {
  switch (icon) {
    case 'dashboard':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'wallets':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2.5" />
          <path d="M16 12h4" />
        </svg>
      );
    case 'budgets':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 20V10M18 20V4M6 20v-4" strokeLinecap="round" />
        </svg>
      );
    case 'profile':
      return (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function Sidebar({ onOpenNewTransaction }: AppNavigationProps) {
  const { pathname } = useLocation();
  const { currentUser, logout } = useAuth();
  const { state, toggleHideBalances } = useFinance();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  useFocusTrap(drawerOpen, drawerRef, () => setDrawerOpen(false));

  const renderSidebarBody = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-2xl p-1.5 focus:outline-none focus:ring-2 focus:ring-brand-600"
        >
          <img
            src={logoUrl}
            alt="Logo SMART MONEY"
            className="h-11 w-11 shrink-0 rounded-2xl border border-brand-100 object-cover shadow-sm"
          />
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-900">
              SMART MONEY
            </span>
            <span className="block text-xs font-medium text-brand-700">
              Quản lý thu chi
            </span>
          </div>
        </Link>

        <nav aria-label="Menu chức năng chính" className="mt-7 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <NavIcon icon={item.icon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {currentUser && (
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <Link
            to="/profile"
            onClick={onNavigate}
            className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-slate-50"
          >
            <img
              src={avatarUrl}
              alt={`Ảnh đại diện của ${currentUser.fullName}`}
              className="h-9 w-9 shrink-0 rounded-full border border-brand-200"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {currentUser.fullName}
              </p>
              <p className="truncate text-xs text-slate-600">
                {currentUser.occupation ?? currentUser.email}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              logout();
            }}
            aria-label="Đăng xuất tài khoản"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-800"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Đăng xuất</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Left Vertical Sidebar */}
      <aside
        aria-label="Thanh điều hướng bên trái"
        className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:block lg:h-screen"
      >
        {renderSidebarBody()}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng"
            tabIndex={-1}
            className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl focus:outline-none"
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Đóng menu điều hướng"
              className="absolute right-3 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
            {renderSidebarBody(() => setDrawerOpen(false))}
          </div>
        </div>
      )}

      {/* Slim Top Bar for Content Area */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 12h18M3 6h18M3 18h18" />
              </svg>
            </button>
            <Link to="/" className="flex items-center gap-2">
              <img
                src={logoUrl}
                alt="Logo SMART MONEY"
                className="h-8 w-8 rounded-lg object-cover"
              />
              <span className="text-sm font-extrabold text-slate-900">
                SMART MONEY
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleHideBalances}
              aria-label={
                state.hideBalances ? 'Hiện số dư tài khoản' : 'Ẩn số dư tài khoản'
              }
              aria-pressed={state.hideBalances}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800"
            >
              <span>+ Thêm</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
