import { createContext } from 'react';
import type { AuthResult, AuthUser } from '../lib/authApi';

export interface AuthState {
  user: AuthUser | null;
  ready: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: { name: string; email: string; password: string; phone?: string }) => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);
