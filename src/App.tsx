import { useCallback, useState } from 'react';
import { HashRouter, Link, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { MultiStepTransactionModal } from './components/MultiStepTransactionModal';
import { FinanceProvider } from './context/FinanceContext';
import { BudgetsPage } from './pages/BudgetsPage';
import { DetailPage } from './pages/DetailPage';
import { ListPage } from './pages/ListPage';
import { ReportsPage } from './pages/ReportsPage';
import { WalletsPage } from './pages/WalletsPage';

function AppShell() {
  const [newTxOpen, setNewTxOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 3500);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header onOpenNewTransaction={() => setNewTxOpen(true)} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <Routes>
          <Route
            path="/"
            element={<ListPage onOpenNewTransaction={() => setNewTxOpen(true)} />}
          />
          <Route path="/item/:id" element={<DetailPage onNotify={notify} />} />
          <Route
            path="/wallets"
            element={
              <WalletsPage
                onNotify={notify}
                onOpenNewTransaction={() => setNewTxOpen(true)}
              />
            }
          />
          <Route path="/budgets" element={<BudgetsPage onNotify={notify} />} />
          <Route path="/reports" element={<ReportsPage onNotify={notify} />} />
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
          SMART MONEY · MSSV 6651071068 · Dữ liệu lưu cục bộ trên trình duyệt (localStorage), số liệu phân tích chỉ mang tính tham khảo.
        </div>
      </footer>

      <MultiStepTransactionModal
        isOpen={newTxOpen}
        onClose={() => setNewTxOpen(false)}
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

export function App() {
  return (
    <FinanceProvider>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </FinanceProvider>
  );
}

export default App;
