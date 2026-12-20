import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ClipboardList, GraduationCap, Globe, LayoutDashboard, LifeBuoy, Megaphone, MessageSquare, Newspaper, ScrollText, Settings, ShieldCheck, TrendingUp, UserCheck, Users, BookOpen, Layers, FileText, CalendarDays } from 'lucide-react';
import PortalShell from '../shared/PortalShell';
import type { NavGroup } from '../shared/PortalShell';
import { useAuth } from '../../hooks/useAuth';
import { usePortal } from '../../hooks/usePortal';
import { rpc } from '../../lib/db';
import { isoDate } from '../../lib/format';
import { num } from '../../lib/rows';
import type { Row } from '../../lib/rows';
import { ROLE_LABEL } from '../../types/portal';
import type { Area } from '../../types/portal';

interface Entry {
  to: string;
  label: string;
  icon: NavGroup['items'][number]['icon'];
  area?: Area;
  end?: boolean;
}

const MENU: Array<{ label: string; items: Entry[] }> = [
  { label: 'Overview', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    label: 'Students',
    items: [
      { to: '/admin/students', label: 'Students', icon: Users, area: 'students' },
      { to: '/admin/applications', label: 'Applications', icon: UserCheck, area: 'students' },
      { to: '/admin/enrolments', label: 'Enrolments', icon: ClipboardList, area: 'students' },
    ],
  },
  {
    label: 'Learning',
    items: [
      { to: '/admin/courses', label: 'Courses', icon: GraduationCap, area: 'courses' },
      { to: '/admin/categories', label: 'Categories', icon: Layers, area: 'courses' },
      { to: '/admin/modules', label: 'Modules', icon: BookOpen, area: 'courses' },
      { to: '/admin/lessons', label: 'Lessons', icon: FileText, area: 'courses' },
      { to: '/admin/materials', label: 'Materials', icon: FileText, area: 'courses' },
      { to: '/admin/paths', label: 'Learning paths', icon: Layers, area: 'courses' },
      { to: '/admin/path-courses', label: 'Path courses', icon: Layers, area: 'courses' },
    ],
  },
  {
    label: 'Mentorship',
    items: [
      { to: '/admin/mentorship', label: 'Programmes', icon: UserCheck, area: 'mentorship' },
      { to: '/admin/mentorship-applications', label: 'Applications', icon: ClipboardList, area: 'mentorship' },
      { to: '/admin/sessions', label: 'Sessions', icon: CalendarDays, area: 'mentorship' },
      { to: '/admin/attendance', label: 'Attendance', icon: ClipboardList, area: 'mentorship' },
      { to: '/admin/mentorship-resources', label: 'Resources', icon: FileText, area: 'mentorship' },
    ],
  },
  {
    label: 'Trading',
    items: [
      { to: '/admin/signals', label: 'Signals', icon: TrendingUp, area: 'signals' },
      { to: '/admin/analysis', label: 'Market analysis', icon: Newspaper, area: 'analysis' },
    ],
  },
  {
    label: 'Community',
    items: [
      { to: '/admin/announcements', label: 'Announcements', icon: Megaphone, area: 'community' },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, area: 'community' },
      { to: '/admin/community', label: 'Members', icon: Users, area: 'community' },
      { to: '/admin/support', label: 'Support', icon: LifeBuoy, area: 'support' },
    ],
  },
  {
    label: 'Website',
    items: [{ to: '/admin/website', label: 'Website content', icon: Globe, area: 'website' }],
  },
  {
    label: 'Insights',
    items: [{ to: '/admin/reports', label: 'Reports', icon: TrendingUp, area: 'reports' }],
  },
  {
    label: 'Settings',
    items: [
      { to: '/admin/settings', label: 'My account', icon: Settings },
      { to: '/admin/roles', label: 'User permissions', icon: ShieldCheck, area: 'roles' },
      { to: '/admin/system', label: 'System configuration', icon: Settings, area: 'settings' },
      { to: '/admin/audit', label: 'Audit logs', icon: ScrollText, area: 'audit' },
    ],
  },
];

function NotificationCentre() {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<Row | null>(null);
  const { can } = usePortal();

  useEffect(() => {
    let alive = true;
    const load = () => {
      const today = new Date();
      const from = new Date(today.getTime() - 30 * 86400000);
      rpc<Row>('kfx_admin_stats', { p_from: isoDate(from), p_to: isoDate(today) })
        .then((r) => {
          if (alive) setStats(r);
        })
        .catch(() => {
          /* the bell simply stays empty when stats are unavailable */
        });
    };
    load();
    const t = window.setInterval(load, 60000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  const pending = num(stats, 'pending_applications');
  const tickets = num(stats, 'unread_messages');
  const classes = num(stats, 'upcoming_classes');
  const total = (can('students') ? pending : 0) + (can('support') ? tickets : 0);
  return (
    <div className="pt-bell">
      <button type="button" className="pt-iconbtn" aria-label={`Notifications, ${total} need attention`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Bell size={20} />
        {total > 0 ? <span className="pt-bell__dot">{total > 99 ? '99+' : total}</span> : null}
      </button>
      {open ? (
        <div className="pt-bell__panel" role="menu">
          <p className="pt-bell__title">Needs your attention</p>
          {can('students') ? (
            <Link role="menuitem" to="/admin/applications" onClick={() => setOpen(false)}>
              <b>{pending}</b> student application{pending === 1 ? '' : 's'} waiting
            </Link>
          ) : null}
          {can('support') ? (
            <Link role="menuitem" to="/admin/support" onClick={() => setOpen(false)}>
              <MessageSquare size={14} aria-hidden="true" /> <b>{tickets}</b> open support request{tickets === 1 ? '' : 's'}
            </Link>
          ) : null}
          {can('mentorship') ? (
            <Link role="menuitem" to="/admin/sessions" onClick={() => setOpen(false)}>
              <b>{classes}</b> upcoming class{classes === 1 ? '' : 'es'}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function AdminLayout() {
  const { signOut } = useAuth();
  const { access, can } = usePortal();
  const groups: NavGroup[] = MENU.map((g) => ({
    label: g.label,
    items: g.items.filter((i) => !i.area || can(i.area)).map(({ to, label, icon, end }) => ({ to, label, icon, end })),
  })).filter((g) => g.items.length > 0);
  const primary = access?.roles[0];
  return <PortalShell variant="admin" title="Admin" groups={groups} userName={access?.fullName ?? ''} userRole={primary ? ROLE_LABEL[primary] : ''} onSignOut={() => void signOut()} topExtra={<NotificationCentre />} />;
}
