export type Role = 'super_admin' | 'admin' | 'instructor' | 'mentor' | 'support' | 'student';

export const STAFF_ROLES: Role[] = ['super_admin', 'admin', 'instructor', 'mentor', 'support'];
export const ALL_ROLES: Role[] = [...STAFF_ROLES, 'student'];

/** Areas of the dashboard. The database function kfx_can(area) is the real authority; this only hides menu items. */
export type Area = 'students' | 'courses' | 'mentorship' | 'signals' | 'analysis' | 'community' | 'support' | 'website' | 'reports' | 'settings' | 'roles' | 'audit';

export interface Access {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  status: string;
  roles: Role[];
}

export function canArea(roles: Role[], area: Area): boolean {
  if (roles.includes('super_admin')) return true;
  if (roles.includes('admin') && area !== 'roles' && area !== 'settings') return true;
  if (roles.includes('instructor') && (area === 'courses' || area === 'analysis')) return true;
  if (roles.includes('mentor') && area === 'mentorship') return true;
  if (roles.includes('support') && (area === 'support' || area === 'community')) return true;
  return false;
}

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: 'Super Administrator',
  admin: 'Administrator',
  instructor: 'Instructor',
  mentor: 'Mentor',
  support: 'Support',
  student: 'Student',
};
