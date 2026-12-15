import { useCallback, useState } from 'react';
import { HashRouter, Link, Route, Routes } from 'react-router-dom';
import bgUrl from './assets/smart-money-bg.jpg';
import {
  MultiStepTransactionModal,
  type QuickTxPreset,
} from './components/MultiStepTransactionModal';
import { Sidebar } from './components/Sidebar';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/authContextDef';
import { FinanceProvider } from './context/FinanceContext';
import { useFinance } from './context/financeContextDef';
import { AuthPage } from './pages/AuthPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { DetailPage } from './pages/DetailPage';
import { ListPage } from './pages/ListPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportsPage } from './pages/ReportsPage';
import { WalletsPage } from './pages/WalletsPage';

function AppShell() {
  const { currentUser } = useAuth();
  const { state, toggleHideBalances } = useFinance();
  const [newTxOpen, setNewTxOpen] = useState(false);
  const [prefilledPreset, setPrefilledPreset] = useState<QuickTxPreset | undefined>(
    undefined,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const openNewTx = useCallback((preset?: string | QuickTxPreset) => {
    if (typeof preset === 'string') {
      setPrefilledPreset({ date: preset });
    } else {
      setPrefilledPreset(preset);
    }
    setNewTxOpen(true);
  }, []);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 3500);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Chuyển thẳng tới nội dung chính
      </a>

      <Sidebar onOpenNewTransaction={() => openNewTx()} />

      <div
        className="flex min-w-0 flex-1 flex-col bg-emerald-50/40 bg-cover bg-fixed bg-center"
        style={{
          backgroundImage: `linear-gradient(rgba(248, 250, 252, 0.88), rgba(248, 250, 252, 0.9)), url(${bgUrl})`,
        }}
      >
        <div className="hidden items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-3 backdrop-blur lg:flex">
          <div className="text-sm text-slate-600">
            Xin chào,{' '}
            <strong className="font-bold text-slate-900">
              {currentUser?.fullName}
            </strong>
            {currentUser?.occupation ? (
              <span className="ml-2 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                {currentUser.occupation}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleHideBalances}
              aria-label={
                state.hideBalances ? 'Hiện số dư tài khoản' : 'Ẩn số dư tài khoản'
              }
              aria-pressed={state.hideBalances}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>{state.hideBalances ? 'Hiện số dư' : 'Ẩn số dư'}</span>
            </button>

            <button
              type="button"
              onClick={() => openNewTx()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-800"
            >
              <span>+ Thêm giao dịch</span>
            </button>
          </div>
        </div>

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          <Routes>
            <Route
              path="/"
              element={
                <ListPage
                  onOpenNewTransaction={openNewTx}
                  onNotify={notify}
                />
              }
            />
            <Route path="/item/:id" element={<DetailPage onNotify={notify} />} />
            <Route
              path="/wallets"
              element={
                <WalletsPage
                  onNotify={notify}
                  onOpenNewTransaction={() => openNewTx()}
                />
              }
            />
            <Route path="/budgets" element={<BudgetsPage onNotify={notify} />} />
            <Route path="/reports" element={<ReportsPage onNotify={notify} />} />
            <Route path="/profile" element={<ProfilePage onNotify={notify} />} />
            <Route
              path="*"
              element={
                <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <h1 className="text-xl font-bold text-slate-900">
                    Trang không tồn tại
                  </h1>
                  <Link
                    to="/"
                    className="mt-4 inline-flex rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
                  >
                    Quay về trang chủ
                  </Link>
                </div>
              }
            />
          </Routes>
        </main>

        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-600">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            SMART MONEY · Tài khoản: {currentUser?.email ?? ''} · Dữ liệu lưu riêng theo từng tài khoản trong trình duyệt (localStorage).
          </div>
        </footer>
      </div>

      <MultiStepTransactionModal
        isOpen={newTxOpen}
        initialPreset={prefilledPreset}
        onClose={() => {
          setNewTxOpen(false);
          setPrefilledPreset(undefined);
        }}
        onSaved={notify}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

function AuthenticatedGate() {
  const { currentUser, isReady } = useAuth();

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
        Đang tải dữ liệu SMART MONEY...
      </div>
    );
  }

  if (!currentUser) {
    return <AuthPage />;
  }

  if (!currentUser.onboardingCompleted) {
    return <OnboardingPage />;
  }

  return (
    <FinanceProvider key={currentUser.id} userId={currentUser.id}>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </FinanceProvider>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AuthenticatedGate />
    </AuthProvider>
  );
}

export default App;
