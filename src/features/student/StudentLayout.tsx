import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, BookOpen, GraduationCap, LayoutDashboard, LifeBuoy, Megaphone, Settings, ShieldCheck, TrendingUp, UserCheck } from 'lucide-react';
import PortalShell from '../shared/PortalShell';
import type { NavGroup } from '../shared/PortalShell';
import { useAuth } from '../../hooks/useAuth';
import { usePortal } from '../../hooks/usePortal';
import { countRows, rpc } from '../../lib/db';
import { CONTROL_ROLES, ROLE_LABEL } from '../../types/portal';

const NAV: NavGroup[] = [
  {
    label: 'Learn',
    items: [
      { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/student/learning', label: 'My learning', icon: GraduationCap },
      { to: '/student/education', label: 'Trading education', icon: BookOpen },
      { to: '/student/mentorship', label: 'My mentorship', icon: UserCheck },
      { to: '/student/signals', label: 'Trading signals', icon: TrendingUp },
    ],
  },
  {
    label: 'Academy',
    items: [
      { to: '/student/community', label: 'Community', icon: Megaphone },
      { to: '/student/notifications', label: 'Notifications', icon: Bell },
      { to: '/student/support', label: 'Help and support', icon: LifeBuoy },
      { to: '/student/profile', label: 'My profile', icon: Settings },
    ],
  },
];

const OPEN_WHILE_WAITING = ['/student', '/student/support', '/student/profile', '/student/notifications'];

function UnreadBell({ userId }: { userId: string }) {
  const [count, setCount] = useState(0);
  const { pathname } = useLocation();
  useEffect(() => {
    let alive = true;
    const load = () => {
      countRows('notifications', [['user_id', 'eq', userId], ['read_at', 'is', null]])
        .then((n) => {
          if (alive) setCount(n);
        })
        .catch(() => {
          /* keep the last known count */
        });
    };
    load();
    const t = window.setInterval(load, 60000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [userId, pathname]);
  return (
    <Link to="/student/notifications" className="pt-iconbtn pt-bell" aria-label={`Notifications, ${count} unread`}>
      <Bell size={20} />
      {count > 0 ? <span className="pt-bell__dot">{count > 99 ? '99+' : count}</span> : null}
    </Link>
  );
}

function StatusGate({ status }: { status: string }) {
  const text: Record<string, { title: string; body: string }> = {
    pending: { title: 'Your application is being reviewed', body: 'Thank you for registering. An administrator will approve your account soon, and you will get a notification. You can still contact support or update your profile.' },
    rejected: { title: 'Your application was not approved', body: 'Please contact academy support if you would like to know more or to apply again.' },
    suspended: { title: 'Your account is deactivated', body: 'Please contact academy support to have your account reactivated.' },
  };
  const t = text[status] ?? text.pending;
  return (
    <div className="pt-gate pt-gate--inline">
      <ShieldCheck size={34} aria-hidden="true" />
      <h1>{t.title}</h1>
      <p>{t.body}</p>
      <div className="pt-gate__actions">
        <Link className="pt-btn pt-btn--primary" to="/student/support">
          Contact support
        </Link>
        <Link className="pt-btn" to="/student">
          Back to my dashboard
        </Link>
      </div>
    </div>
  );
}

export default function StudentLayout() {
  const { signOut } = useAuth();
  const { access, isStaff, hasRole } = usePortal();
  const { pathname } = useLocation();
  const status = access?.status ?? 'pending';
  const blocked = !isStaff && status !== 'active' && !OPEN_WHILE_WAITING.some((p) => pathname === p || (p !== '/student' && pathname.startsWith(`${p}/`)));
  const uid = access?.userId;
  useEffect(() => {
    if (!uid) return;
    rpc('kfx_register_session', { p_user_agent: navigator.userAgent.slice(0, 300) }).catch(() => undefined);
  }, [uid]);
  const primary = access?.roles[0];
  return (
    <PortalShell
      variant="student"
      title="Student"
      groups={NAV}
      userName={access?.fullName ?? ''}
      userRole={primary ? ROLE_LABEL[primary] : ''}
      onSignOut={() => void signOut()}
      topExtra={
        <>
          {isStaff ? (
            <Link className="pt-btn pt-btn--sm" to={hasRole(CONTROL_ROLES) ? '/control' : '/admin'}>
              Admin
            </Link>
          ) : null}
          {access ? <UnreadBell userId={access.userId} /> : null}
        </>
      }
      gate={blocked ? <StatusGate status={status} /> : undefined}
    />
  );
}
