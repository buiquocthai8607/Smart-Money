import { createContext, useContext } from 'react';
import type { PublicUser } from '../types';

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
  updateProfile: (fullName: string) => AuthActionResult;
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
