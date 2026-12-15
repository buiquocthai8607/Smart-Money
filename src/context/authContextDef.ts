import { createContext, useContext } from 'react';
import type { ExtraIncomeItem, PublicUser } from '../types';

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  includeSampleData: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface OnboardingPayload {
  fullName: string;
  age: number;
  occupation: string;
  estimatedSalary: number;
  salaryReceivedThisMonth: boolean;
  extraIncomes: ExtraIncomeItem[];
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
}

export interface AuthContextValue {
  currentUser: PublicUser | null;
  isReady: boolean;
  register: (input: RegisterInput) => Promise<AuthActionResult>;
  login: (input: LoginInput) => Promise<AuthActionResult>;
  loginAsDemo: () => Promise<void>;
  logout: () => void;
  completeOnboarding: (payload: OnboardingPayload) => AuthActionResult;
  markSalaryReceived: () => void;
  updateProfile: (
    fullName: string,
    age?: number,
    occupation?: string,
  ) => AuthActionResult;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<AuthActionResult>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
