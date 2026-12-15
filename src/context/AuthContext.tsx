import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  buildDemoUserRecord,
  createEmptyUserFinanceState,
  createOnboardedFinanceState,
  createSampleUserFinanceState,
  DEMO_EMAIL,
  DEMO_PASSWORD_DEFAULT,
  DEMO_USER_ID,
  hashPassword,
  loadFinanceStateForUser,
  saveFinanceStateForUser,
  SESSION_STORAGE_KEY,
  USERS_STORAGE_KEY,
} from '../authHelpers';
import type { AuthSession, PublicUser, UserAccount } from '../types';
import { validateEmail } from '../utils';
import {
  AuthContext,
  type AuthActionResult,
  type AuthContextValue,
  type LoginInput,
  type OnboardingPayload,
  type RegisterInput,
} from './authContextDef';

function toPublicUser(account: UserAccount): PublicUser {
  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    createdAt: account.createdAt,
    isDemo: account.isDemo,
    age: account.age,
    occupation: account.occupation,
    estimatedSalary: account.estimatedSalary,
    salaryReceivedThisMonth: account.salaryReceivedThisMonth,
    extraIncomes: account.extraIncomes,
    onboardingCompleted: account.onboardingCompleted,
  };
}

function readStoredUsers(): UserAccount[] {
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is UserAccount =>
        typeof item === 'object' &&
        item !== null &&
        'id' in item &&
        'email' in item &&
        'passwordHash' in item &&
        'fullName' in item,
    );
  } catch {
    return [];
  }
}

function writeStoredUsers(users: UserAccount[]): void {
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'userId' in parsed &&
      typeof (parsed as { userId: unknown }).userId === 'string'
    ) {
      return parsed as AuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredSession(session: AuthSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserAccount[]>(() => readStoredUsers());
  const [currentUserId, setCurrentUserId] = useState<string | null>(
    () => readStoredSession()?.userId ?? null,
  );
  const [isReady, setIsReady] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    const initDemo = async (): Promise<void> => {
      const existing = readStoredUsers();
      const hasDemo = existing.some((u) => u.id === DEMO_USER_ID);
      if (!hasDemo) {
        const demoHash = await hashPassword(DEMO_PASSWORD_DEFAULT);
        const demoUser = buildDemoUserRecord(demoHash);
        const nextUsers = [demoUser, ...existing];
        if (!cancelled) {
          writeStoredUsers(nextUsers);
          setUsers(nextUsers);
        }
      }
      if (!cancelled) {
        setIsReady(true);
      }
    };
    void initDemo();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentUser = useMemo<PublicUser | null>(() => {
    if (!currentUserId) {
      return null;
    }
    const found = users.find((u) => u.id === currentUserId);
    return found ? toPublicUser(found) : null;
  }, [users, currentUserId]);

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthActionResult> => {
      const fullName = input.fullName.trim();
      const email = input.email.trim().toLowerCase();

      if (fullName.length < 2) {
        return { ok: false, error: 'Họ và tên phải có ít nhất 2 ký tự.' };
      }
      if (!validateEmail(email)) {
        return { ok: false, error: 'Địa chỉ email chưa đúng định dạng.' };
      }
      if (input.password.length < 6) {
        return { ok: false, error: 'Mật khẩu phải có ít nhất 6 ký tự.' };
      }

      const duplicate = users.some((u) => u.email.toLowerCase() === email);
      if (duplicate) {
        return {
          ok: false,
          error: 'Email này đã được đăng ký. Vui lòng đăng nhập hoặc chọn email khác.',
        };
      }

      const passwordHash = await hashPassword(input.password);
      const newUser: UserAccount = {
        id: `user-${Date.now()}`,
        fullName,
        email,
        passwordHash,
        createdAt: new Date().toISOString().slice(0, 10),
        onboardingCompleted: false,
      };

      const initialFinance = input.includeSampleData
        ? createSampleUserFinanceState()
        : createEmptyUserFinanceState();
      saveFinanceStateForUser(newUser.id, initialFinance);

      const nextUsers = [...users, newUser];
      writeStoredUsers(nextUsers);
      setUsers(nextUsers);

      writeStoredSession({
        userId: newUser.id,
        loggedInAt: new Date().toISOString(),
      });
      setCurrentUserId(newUser.id);
      return { ok: true };
    },
    [users],
  );

  const login = useCallback(
    async (input: LoginInput): Promise<AuthActionResult> => {
      const email = input.email.trim().toLowerCase();
      if (!validateEmail(email)) {
        return { ok: false, error: 'Email đăng nhập chưa đúng định dạng.' };
      }
      if (!input.password) {
        return { ok: false, error: 'Vui lòng nhập mật khẩu.' };
      }

      const found = users.find((u) => u.email.toLowerCase() === email);
      if (!found) {
        return {
          ok: false,
          error: 'Không tìm thấy tài khoản với email này.',
        };
      }

      const candidateHash = await hashPassword(input.password);
      if (candidateHash !== found.passwordHash) {
        return { ok: false, error: 'Mật khẩu không chính xác.' };
      }

      writeStoredSession({
        userId: found.id,
        loggedInAt: new Date().toISOString(),
      });
      setCurrentUserId(found.id);
      return { ok: true };
    },
    [users],
  );

  const loginAsDemo = useCallback(async (): Promise<void> => {
    let target = users.find(
      (u) => u.id === DEMO_USER_ID || u.email === DEMO_EMAIL,
    );
    if (!target) {
      const demoHash = await hashPassword(DEMO_PASSWORD_DEFAULT);
      target = buildDemoUserRecord(demoHash);
      const nextUsers = [target, ...users];
      writeStoredUsers(nextUsers);
      setUsers(nextUsers);
    }
    writeStoredSession({
      userId: target.id,
      loggedInAt: new Date().toISOString(),
    });
    setCurrentUserId(target.id);
  }, [users]);

  const logout = useCallback((): void => {
    writeStoredSession(null);
    setCurrentUserId(null);
  }, []);

  const completeOnboarding = useCallback(
    (payload: OnboardingPayload): AuthActionResult => {
      if (!currentUserId) {
        return { ok: false, error: 'Phiên đăng nhập không hợp lệ.' };
      }
      const trimmedName = payload.fullName.trim();
      if (trimmedName.length < 2) {
        return { ok: false, error: 'Họ và tên phải có ít nhất 2 ký tự.' };
      }
      if (payload.age < 12 || payload.age > 100) {
        return { ok: false, error: 'Tuổi hợp lệ từ 12 đến 100.' };
      }
      if (payload.occupation.trim().length < 2) {
        return { ok: false, error: 'Vui lòng nhập hoặc chọn nghề nghiệp.' };
      }
      if (payload.estimatedSalary < 0) {
        return { ok: false, error: 'Lương ước tính không thể là số âm.' };
      }

      const existingFinance = loadFinanceStateForUser(currentUserId);
      const nextFinance = createOnboardedFinanceState(existingFinance, {
        estimatedSalary: payload.estimatedSalary,
        salaryReceivedThisMonth: payload.salaryReceivedThisMonth,
        extraIncomes: payload.extraIncomes,
      });
      saveFinanceStateForUser(currentUserId, nextFinance);

      const nextUsers = users.map((u) =>
        u.id === currentUserId
          ? {
              ...u,
              fullName: trimmedName,
              age: payload.age,
              occupation: payload.occupation.trim(),
              estimatedSalary: Math.round(payload.estimatedSalary),
              salaryReceivedThisMonth: payload.salaryReceivedThisMonth,
              extraIncomes: payload.extraIncomes,
              onboardingCompleted: true,
            }
          : u,
      );
      writeStoredUsers(nextUsers);
      setUsers(nextUsers);
      return { ok: true };
    },
    [users, currentUserId],
  );

  const markSalaryReceived = useCallback((): void => {
    if (!currentUserId) {
      return;
    }
    const nextUsers = users.map((u) =>
      u.id === currentUserId ? { ...u, salaryReceivedThisMonth: true } : u,
    );
    writeStoredUsers(nextUsers);
    setUsers(nextUsers);
  }, [users, currentUserId]);

  const updateProfile = useCallback(
    (
      fullName: string,
      age?: number,
      occupation?: string,
    ): AuthActionResult => {
      const trimmed = fullName.trim();
      if (trimmed.length < 2) {
        return { ok: false, error: 'Tên hiển thị phải có ít nhất 2 ký tự.' };
      }
      if (!currentUserId) {
        return { ok: false, error: 'Phiên đăng nhập không hợp lệ.' };
      }

      const nextUsers = users.map((u) =>
        u.id === currentUserId
          ? {
              ...u,
              fullName: trimmed,
              age: age ?? u.age,
              occupation: occupation?.trim() || u.occupation,
            }
          : u,
      );
      writeStoredUsers(nextUsers);
      setUsers(nextUsers);
      return { ok: true };
    },
    [users, currentUserId],
  );

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string,
    ): Promise<AuthActionResult> => {
      if (!currentUserId) {
        return { ok: false, error: 'Bạn chưa đăng nhập.' };
      }
      const found = users.find((u) => u.id === currentUserId);
      if (!found) {
        return { ok: false, error: 'Không tìm thấy tài khoản.' };
      }
      const currentHash = await hashPassword(currentPassword);
      if (currentHash !== found.passwordHash) {
        return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
      }
      const nextHash = await hashPassword(newPassword);
      const nextUsers = users.map((u) =>
        u.id === currentUserId ? { ...u, passwordHash: nextHash } : u,
      );
      writeStoredUsers(nextUsers);
      setUsers(nextUsers);
      return { ok: true };
    },
    [users, currentUserId],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      isReady,
      register,
      login,
      loginAsDemo,
      logout,
      completeOnboarding,
      markSalaryReceived,
      updateProfile,
      changePassword,
    }),
    [
      currentUser,
      isReady,
      register,
      login,
      loginAsDemo,
      logout,
      completeOnboarding,
      markSalaryReceived,
      updateProfile,
      changePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
