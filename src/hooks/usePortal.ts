import { useContext } from 'react';
import { PortalContext } from '../app/portalContext';
import type { PortalState } from '../app/portalContext';

export function usePortal(): PortalState {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside <PortalProvider>');
  return ctx;
}
