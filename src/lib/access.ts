import { rpc } from './db';
import type { Row } from './rows';
import type { Access, Role } from '../types/portal';
import { ALL_ROLES } from '../types/portal';

/** Asks the database who the signed-in user is. Roles come from the server, never from the browser. */
export async function fetchAccess(): Promise<Access | null> {
  const raw = await rpc<Row | null>('kfx_my_access');
  if (!raw || typeof raw !== 'object') return null;
  const rolesRaw = Array.isArray(raw.roles) ? (raw.roles as unknown[]) : [];
  const roles = rolesRaw.filter((r): r is Role => typeof r === 'string' && (ALL_ROLES as string[]).includes(r));
  return {
    userId: String(raw.user_id ?? ''),
    fullName: String(raw.full_name ?? ''),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    status: String(raw.status ?? 'pending'),
    roles,
    aal: String(raw.aal ?? 'aal1'),
    sessionOk: raw.session_ok !== false,
  };
}
