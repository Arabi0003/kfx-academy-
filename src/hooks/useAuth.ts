import { useContext } from 'react';
import { AuthContext } from '../app/authContext';
import type { AuthState } from '../app/authContext';

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
