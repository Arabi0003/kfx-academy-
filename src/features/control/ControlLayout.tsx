import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ClipboardList, FileText, GraduationCap, Globe, Images, KeyRound, LayoutDashboard, LifeBuoy, Mail, Megaphone, Newspaper, Palette, Rocket, ScrollText, Settings, ShieldCheck, Sliders, TrendingUp, UserCog, UserCheck, Users } from 'lucide-react';
import PortalShell from '../shared/PortalShell';
import type { NavGroup } from '../shared/PortalShell';
import { useAuth } from '../../hooks/useAuth';
import { usePortal } from '../../hooks/usePortal';
import { fetchAccess } from '../../lib/access';
import { rpc } from '../../lib/db';
import { ROLE_LABEL } from '../../types/portal';
import type { Area } from '../../types/portal';
import { useIdleLogout } from './useIdleLogout';

interface Entry {
  to: string;
  label: string;
  icon: NavGroup['items'][number]['icon'];
  area?: Area;
  end?: boolean;
}

const MENU: Array<{ label: string; items: Entry[] }> = [
  { label: 'Command', items: [{ to: '/control', label: 'Overview', icon: LayoutDashboard, end: true }] },
  {
    label: 'People',
    items: [
      { to: '/control/students', label: 'Students', icon: Users, area: 'students' },
      { to: '/control/applications', label: 'Applications', icon: UserCheck, area: 'students' },
      { to: '/control/enrolments', label: 'Enrolments', icon: ClipboardList, area: 'students' },
      { to: '/control/administrators', label: 'Administrators', icon: UserCog, area: 'admins' },
      { to: '/control/permissions', label: 'Permissions', icon: KeyRound, area: 'roles' },
    ],
  },
  {
    label: 'Website',
    items: [
      { to: '/control/pages', label: 'Pages', icon: FileText, area: 'content' },
      { to: '/control/sections', label: 'Home sections', icon: FileText, area: 'content' },
      { to: '/control/hero', label: 'Hero slideshow', icon: Sliders, area: 'hero' },
      { to: '/control/design', label: 'Design and themes', icon: Palette, area: 'design' },
      { to: '/control/media', label: 'Media library', icon: Images, area: 'media' },
      { to: '/control/site-settings', label: 'Site settings', icon: Globe, area: 'site_settings' },
    ],
  },
  {
    label: 'Communication',
    items: [
      { to: '/control/messages', label: 'Messages', icon: Mail, area: 'messages' },
      { to: '/control/notifications', label: 'Notifications', icon: Bell, area: 'notifications' },
      { to: '/control/announcements', label: 'Announcements', icon: Megaphone, area: 'community' },
      { to: '/control/support', label: 'Student support', icon: LifeBuoy, area: 'support' },
    ],
  },
  {
    label: 'Academy',
    items: [
      { to: '/control/courses', label: 'Courses', icon: GraduationCap, area: 'courses' },
      { to: '/control/lessons', label: 'Lessons', icon: FileText, area: 'courses' },
      { to: '/control/mentorship', label: 'Mentorship', icon: UserCheck, area: 'mentorship' },
      { to: '/control/signals', label: 'Trading signals', icon: TrendingUp, area: 'signals' },
      { to: '/control/analysis', label: 'Market analysis', icon: Newspaper, area: 'analysis' },
      { to: '/control/reports', label: 'Reports', icon: TrendingUp, area: 'reports' },
    ],
  },
  {
    label: 'Security and system',
    items: [
      { to: '/control/security', label: 'Security', icon: ShieldCheck, area: 'security' },
      { to: '/control/audit', label: 'Audit logs', icon: ScrollText, area: 'audit' },
      { to: '/control/deployments', label: 'Deployments', icon: Rocket, area: 'deployments_view' },
      { to: '/control/account', label: 'My account', icon: Settings },
    ],
  },
];

function Bell2() {
  const [count, setCount] = useState(0);
  const { can } = usePortal();
  useEffect(() => {
    if (!can('notifications')) return;
    let alive = true;
    const load = () => {
      rpc<number>('kfx_unread_notifications')
        .then((n) => {
          if (alive) setCount(Number(n) || 0);
        })
        .catch(() => undefined);
    };
    load();
    const t = window.setInterval(load, 60000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [can]);
  if (!can('notifications')) return null;
  return (
    <Link to="/control/notifications" className="pt-iconbtn pt-bell" aria-label={`Notifications, ${count} unread`}>
      <Bell size={20} />
      {count > 0 ? <span className="pt-bell__dot">{count > 99 ? '99+' : count}</span> : null}
    </Link>
  );
}

export default function ControlLayout() {
  const { signOut } = useAuth();
  const { access, can } = usePortal();
  const out = useCallback(() => void signOut(), [signOut]);
  useIdleLogout(30, out);

  // Keep the session record fresh and leave at once if the session was revoked or downgraded.
  useEffect(() => {
    const ua = navigator.userAgent.slice(0, 300);
    const beat = () => {
      rpc('kfx_register_session', { p_user_agent: ua }).catch(() => undefined);
      fetchAccess()
        .then((a) => {
          if (a && (a.aal !== 'aal2' || !a.sessionOk)) out();
        })
        .catch(() => undefined);
    };
    beat();
    const t = window.setInterval(beat, 120000);
    return () => window.clearInterval(t);
  }, [out]);

  const groups: NavGroup[] = MENU.map((g) => ({
    label: g.label,
    items: g.items.filter((i) => !i.area || can(i.area)).map(({ to, label, icon, end }) => ({ to, label, icon, end })),
  })).filter((g) => g.items.length > 0);
  const primary = access?.roles.find((r) => r !== 'student');
  return <PortalShell variant="control" title="Control Center" groups={groups} userName={access?.fullName ?? ''} userRole={primary ? ROLE_LABEL[primary] : ''} onSignOut={out} topExtra={<Bell2 />} />;
}
