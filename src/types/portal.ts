export type Role =
  | 'owner' | 'system_admin' | 'content_admin' | 'student_manager' | 'support_manager' | 'tech_officer'
  | 'super_admin' | 'admin' | 'instructor' | 'mentor' | 'support' | 'student';

/** Roles of the earlier administrator portal (/admin). */
export const STAFF_ROLES: Role[] = ['super_admin', 'admin', 'instructor', 'mentor', 'support'];
/** Roles of the Master Control Center (/control). They only work on a two-step (aal2) session. */
export const CONTROL_ROLES: Role[] = ['owner', 'system_admin', 'content_admin', 'student_manager', 'support_manager', 'tech_officer'];
export const ALL_ROLES: Role[] = [...STAFF_ROLES, ...CONTROL_ROLES, 'student'];

export type LegacyArea = 'students' | 'courses' | 'mentorship' | 'signals' | 'analysis' | 'community' | 'support' | 'website' | 'reports' | 'settings' | 'roles' | 'audit';
export type ControlArea =
  | 'content' | 'design' | 'hero' | 'media' | 'messages' | 'notifications' | 'site_settings' | 'security'
  | 'owner_security' | 'admins' | 'deployments_view' | 'deployments_request' | 'deployments_approve';
/** Areas of the dashboards. The database function kfx_can(area) is the real authority; this only hides menu items. */
export type Area = LegacyArea | ControlArea;

export interface Access {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  status: string;
  roles: Role[];
  aal: string;
  sessionOk: boolean;
}

const LEGACY: LegacyArea[] = ['students', 'courses', 'mentorship', 'signals', 'analysis', 'community', 'support', 'website', 'reports', 'settings', 'roles', 'audit'];

const MATRIX: Partial<Record<Role, Area[] | '*'>> = {
  owner: '*',
  system_admin: ['students', 'courses', 'mentorship', 'signals', 'analysis', 'community', 'support', 'website', 'reports', 'audit', 'content', 'design', 'hero', 'media', 'messages', 'notifications', 'site_settings', 'security', 'deployments_view', 'deployments_request'],
  content_admin: ['content', 'design', 'hero', 'media', 'notifications', 'analysis'],
  student_manager: ['students', 'community', 'reports', 'notifications', 'courses', 'mentorship'],
  support_manager: ['support', 'messages', 'community', 'notifications'],
  tech_officer: ['deployments_view', 'deployments_request', 'site_settings', 'security', 'audit', 'media', 'notifications'],
};

/** Mirrors the database permission matrix. Used only to hide menu items. */
export function canArea(roles: Role[], area: Area): boolean {
  const isLegacy = (LEGACY as string[]).includes(area);
  if (isLegacy) {
    if (roles.includes('super_admin')) return true;
    if (roles.includes('admin') && area !== 'roles' && area !== 'settings') return true;
    if (roles.includes('instructor') && (area === 'courses' || area === 'analysis')) return true;
    if (roles.includes('mentor') && area === 'mentorship') return true;
    if (roles.includes('support') && (area === 'support' || area === 'community')) return true;
  }
  return roles.some((r) => {
    const grant = MATRIX[r];
    return grant === '*' || (Array.isArray(grant) && grant.includes(area));
  });
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Super Owner',
  system_admin: 'System Administrator',
  content_admin: 'Content Administrator',
  student_manager: 'Student Manager',
  support_manager: 'Support Manager',
  tech_officer: 'Technical Maintenance Officer',
  super_admin: 'Super Administrator',
  admin: 'Administrator',
  instructor: 'Instructor',
  mentor: 'Mentor',
  support: 'Support',
  student: 'Student',
};
