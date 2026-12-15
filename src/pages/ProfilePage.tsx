import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import avatarUrl from '../assets/user-avatar.svg';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../context/authContextDef';
import { useFinance } from '../context/financeContextDef';
import { computeWalletBalance, formatMoney, formatShortDate } from '../financeHelpers';

interface ProfilePageProps {
  onNotify: (message: string) => void;
}

export function ProfilePage({ onNotify }: ProfilePageProps) {
  const { currentUser, updateProfile, changePassword, logout } = useAuth();
  const { state, clearPersonalData, resetDemoData } = useFinance();

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [age, setAge] = useState(String(currentUser?.age ?? ''));
  const [occupation, setOccupation] = useState(currentUser?.occupation ?? '');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [clearModalOpen, setClearModalOpen] = useState(false);

  const totalAssets = useMemo(
    () =>
      state.wallets.reduce(
        (sum, w) => sum + computeWalletBalance(w, state.transactions),
        0,
      ),
    [state.wallets, state.transactions],
  );

  if (!currentUser) {
    return null;
  }

  const handleUpdateProfile = (event: React.FormEvent): void => {
    event.preventDefault();
    setProfileError('');
    const parsedAge = age ? Number(age) : undefined;
    const result = updateProfile(fullName, parsedAge, occupation);
    if (!result.ok) {
      setProfileError(result.error ?? 'Không thể cập nhật hồ sơ.');
      return;
    }
    onNotify('Đã cập nhật hồ sơ cá nhân thành công.');
  };

  const handleChangePassword = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp.');
      return;
    }
    const result = await changePassword(currentPassword, newPassword);
    if (!result.ok) {
      setPasswordError(result.error ?? 'Không thể đổi mật khẩu.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onNotify('Đã đổi mật khẩu thành công.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Hồ sơ tài khoản cá nhân
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý thông tin đăng nhập, mật khẩu và không gian dữ liệu thu chi riêng của bạn
          </p>
        </div>
        <Link
          to="/"
          className="self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"
        >
          ← Về tổng quan
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex items-center gap-4">
            <img
              src={avatarUrl}
              alt={`Ảnh đại diện của ${currentUser.fullName}`}
              className="h-16 w-16 rounded-full border-2 border-brand-200"
            />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-slate-900">
                {currentUser.fullName}
              </h2>
              <p className="truncate text-sm text-slate-600">{currentUser.email}</p>
              <span className="mt-1 inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                {currentUser.isDemo ? 'Tài khoản Demo' : 'Tài khoản cá nhân'}
              </span>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Ngày tạo tài khoản:</dt>
              <dd className="font-semibold text-slate-900">
                {formatShortDate(currentUser.createdAt)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Số ví đang có:</dt>
              <dd className="font-semibold text-slate-900">
                {state.wallets.length} ví
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Tổng số giao dịch riêng:</dt>
              <dd className="font-semibold text-slate-900">
                {state.transactions.length} giao dịch
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Tổng tài sản hiện tại:</dt>
              <dd className="font-bold text-brand-700">
                {formatMoney(totalAssets, state.hideBalances)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setClearModalOpen(true)}
              className="w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100"
            >
              Xóa toàn bộ thu chi của tôi (về 0 ₫)
            </button>
            {currentUser.isDemo && (
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  onNotify('Đã khôi phục 28 giao dịch mẫu cho tài khoản Demo.');
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Khôi phục 28 giao dịch mẫu
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="w-full rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"
            >
              Đăng xuất / Chuyển tài khoản khác
            </button>
          </div>
        </section>

        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Cập nhật thông tin cá nhân
            </h2>
            <form onSubmit={handleUpdateProfile} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Tên hiển thị
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-age"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Tuổi
                  </label>
                  <input
                    id="profile-age"
                    type="number"
                    min={12}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-occupation"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Nghề nghiệp
                  </label>
                  <input
                    id="profile-occupation"
                    type="text"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Email đăng nhập
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={currentUser.email}
                  disabled
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
                />
              </div>
              {profileError && (
                <p className="text-xs font-semibold text-rose-700">
                  {profileError}
                </p>
              )}
              <button
                type="submit"
                className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Lưu tên hiển thị
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Đổi mật khẩu</h2>
            <form
              onSubmit={(e) => {
                void handleChangePassword(e);
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label
                  htmlFor="cur-pass"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Mật khẩu hiện tại
                </label>
                <input
                  id="cur-pass"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-pass"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Mật khẩu mới
                  </label>
                  <input
                    id="new-pass"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Ít nhất 6 ký tự"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirm-new-pass"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Xác nhận mật khẩu mới
                  </label>
                  <input
                    id="confirm-new-pass"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>
              </div>
              {passwordError && (
                <p className="text-xs font-semibold text-rose-700">
                  {passwordError}
                </p>
              )}
              <button
                type="submit"
                className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                Cập nhật mật khẩu
              </button>
            </form>
          </section>
        </div>
      </div>

      <ConfirmModal
        isOpen={clearModalOpen}
        title="Làm mới toàn bộ dữ liệu tài khoản này?"
        message="Tất cả giao dịch, ngân sách và mục tiêu tiết kiệm của tài khoản hiện tại sẽ bị xóa và đặt lại thành 3 ví mặc định với số dư 0 ₫. Các tài khoản người dùng khác không bị ảnh hưởng."
        confirmLabel="Xóa dữ liệu của tôi"
        onConfirm={() => {
          clearPersonalData();
          setClearModalOpen(false);
          onNotify('Đã đặt lại dữ liệu thu chi của tài khoản về 0 ₫.');
        }}
        onCancel={() => setClearModalOpen(false)}
      />
    </div>
  );
}
