import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext } from './authContext';
import type { AuthState } from './authContext';
import { AUTH_CONFIGURED, requestPasswordReset, restoreSession, signIn as apiSignIn, signOut as apiSignOut, signUp as apiSignUp } from '../lib/authApi';
import type { AuthUser } from '../lib/authApi';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(!AUTH_CONFIGURED);

  useEffect(() => {
    if (!AUTH_CONFIGURED) return;
    let alive = true;
    restoreSession().then((u) => {
      if (!alive) return;
      setUser(u);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      ready,
      configured: AUTH_CONFIGURED,
      signIn: async (email, password) => {
        const result = await apiSignIn(email, password);
        if (result.ok) setUser(result.user);
        return result;
      },
      signUp: async (input) => {
        const result = await apiSignUp(input);
        if (result.ok && result.user) setUser(result.user);
        return result;
      },
      resetPassword: (email) => requestPasswordReset(email),
      signOut: async () => {
        await apiSignOut();
        setUser(null);
      },
    }),
    [user, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
