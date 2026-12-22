import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { PortalContext } from './portalContext';
import type { PortalState } from './portalContext';
import { useAuth } from '../hooks/useAuth';
import { fetchAccess } from '../lib/access';
import { errorMessage } from '../lib/db';
import { SESSION_EXPIRED_EVENT } from '../lib/authApi';
import { CONTROL_ROLES, STAFF_ROLES, canArea } from '../types/portal';
import type { Access, Area, Role } from '../types/portal';
import '../styles/portal.css';

interface Result {
  uid: string;
  access: Access | null;
  error: string | null;
}

/** Loads the signed-in user's server-verified roles and exposes them to both portals. */
export default function PortalProvider({ children }: { children: ReactNode }) {
  const { user, ready, signOut } = useAuth();
  const userId = user?.id ?? null;
  const [result, setResult] = useState<Result | null>(null);
  const [nonce, setNonce] = useState(0);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!ready || !userId) return;
    let alive = true;
    fetchAccess()
      .then((access) => {
        if (alive) setResult({ uid: userId, access, error: null });
      })
      .catch((e: unknown) => {
        if (alive) setResult({ uid: userId, access: null, error: errorMessage(e) });
      });
    return () => {
      alive = false;
    };
  }, [ready, userId, nonce]);

  useEffect(() => {
    const onExpired = () => {
      setExpired(true);
      void signOut();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [signOut]);

  const refresh = useCallback(() => {
    setResult(null);
    setNonce((n) => n + 1);
  }, []);

  const value = useMemo<PortalState>(() => {
    const current = result && result.uid === userId ? result : null;
    const access = current?.access ?? null;
    const roles = access?.roles ?? [];
    return {
      access,
      loading: !ready || (userId !== null && current === null),
      error: current?.error ?? null,
      expired,
      isStaff: roles.some((r) => STAFF_ROLES.includes(r) || CONTROL_ROLES.includes(r)),
      hasRole: (wanted: Role[]) => roles.some((r) => wanted.includes(r)),
      can: (area: Area) => canArea(roles, area),
      refresh,
    };
  }, [result, userId, ready, expired, refresh]);

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
