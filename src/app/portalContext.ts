import { createContext } from 'react';
import type { Access, Area, Role } from '../types/portal';

export interface PortalState {
  access: Access | null;
  loading: boolean;
  error: string | null;
  expired: boolean;
  isStaff: boolean;
  hasRole: (roles: Role[]) => boolean;
  can: (area: Area) => boolean;
  refresh: () => void;
}

export const PortalContext = createContext<PortalState | null>(null);
