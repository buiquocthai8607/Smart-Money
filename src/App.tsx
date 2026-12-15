import { useCallback, useState } from 'react';
import { HashRouter, Link, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { MultiStepTransactionModal } from './components/MultiStepTransactionModal';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/authContextDef';
import { FinanceProvider } from './context/FinanceContext';
import { AuthPage } from './pages/AuthPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { DetailPage } from './pages/DetailPage';
import { ListPage } from './pages/ListPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportsPage } from './pages/ReportsPage';
import { WalletsPage } from './pages/WalletsPage';

function AppShell() {
  const { currentUser } = useAuth();
  const [newTxOpen, setNewTxOpen] = useState(false);
  const [prefilledDate, setPrefilledDate] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const openNewTx = useCallback((initialDate?: string) => {
    setPrefilledDate(initialDate);
    setNewTxOpen(true);
  }, []);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 3500);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Chuyển thẳng tới nội dung chính
      </a>

      <Header onOpenNewTransaction={() => openNewTx()} />

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Routes>
          <Route
            path="/"
            element={<ListPage onOpenNewTransaction={openNewTx} />}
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
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          SMART MONEY · Tài khoản: {currentUser?.email ?? ''} · Dữ liệu lưu riêng theo từng tài khoản trong trình duyệt (localStorage), số liệu phân tích chỉ mang tính tham khảo.
        </div>
      </footer>

      <MultiStepTransactionModal
        isOpen={newTxOpen}
        initialDate={prefilledDate}
        onClose={() => {
          setNewTxOpen(false);
          setPrefilledDate(undefined);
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
