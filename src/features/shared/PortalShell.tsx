import { Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Skeleton } from '../../components/portal/ui';
import { LOGO } from '../../data/assets';
import { useLockBody } from '../../hooks/useLockBody';

export interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}
export interface NavGroup {
  label: string;
  items: NavEntry[];
}

interface Props {
  variant: 'admin' | 'student' | 'control';
  title: string;
  groups: NavGroup[];
  userName: string;
  userRole: string;
  onSignOut: () => void;
  topExtra?: ReactNode;
  gate?: ReactNode;
}

const STORE = 'kfx-portal-collapsed';

export default function PortalShell({ variant, title, groups, userName, userRole, onSignOut, topExtra, gate }: Props) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORE) === '1';
    } catch {
      return false;
    }
  });
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();
  useLockBody(drawer);

  useEffect(() => {
    setDrawer(false);
  }, [pathname]);

  const toggleCollapse = () => {
    setCollapsed((v) => {
      try {
        localStorage.setItem(STORE, v ? '0' : '1');
      } catch {
        /* preference just is not remembered */
      }
      return !v;
    });
  };

  return (
    <div className={`pt-shell pt-shell--${variant} ${collapsed ? 'is-collapsed' : ''}`}>
      <a className="skip-link" href="#portal-main">
        Skip to content
      </a>
      <aside className={`pt-side ${drawer ? 'is-open' : ''}`} aria-label={`${title} navigation`}>
        <div className="pt-side__brand">
          <img src={LOGO.small} alt="" width={40} height={Math.round(40 / LOGO.aspect)} />
          <span>
            <b>KFX</b> {title}
          </span>
          <button type="button" className="pt-iconbtn pt-side__close" aria-label="Close menu" onClick={() => setDrawer(false)}>
            <X size={20} />
          </button>
        </div>
        <nav className="pt-side__nav">
          {groups.map((g) => (
            <div key={g.label} className="pt-side__group">
              <p className="pt-side__label">{g.label}</p>
              {g.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `pt-side__link ${isActive ? 'is-active' : ''}`} title={item.label}>
                  <item.icon size={19} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="pt-side__foot">
          <Link to="/" className="pt-side__link" title="Back to the website">
            <ChevronLeft size={19} aria-hidden="true" />
            <span>Back to website</span>
          </Link>
          <button type="button" className="pt-side__collapse" onClick={toggleCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
      </aside>
      {drawer ? <button type="button" className="pt-side__backdrop" aria-label="Close menu" onClick={() => setDrawer(false)} /> : null}

      <div className="pt-main">
        <header className="pt-top">
          <button type="button" className="pt-iconbtn pt-top__menu" aria-label="Open menu" onClick={() => setDrawer(true)}>
            <Menu size={22} />
          </button>
          <p className="pt-top__title">{title}</p>
          <div className="pt-top__right">
            {topExtra}
            <div className="pt-user">
              <span className="pt-user__avatar" aria-hidden="true">
                {userName.slice(0, 1).toUpperCase() || '?'}
              </span>
              <span className="pt-user__text">
                <b>{userName || 'Account'}</b>
                <small>{userRole}</small>
              </span>
            </div>
            <button type="button" className="pt-iconbtn" aria-label="Sign out" title="Sign out" onClick={onSignOut}>
              <LogOut size={19} />
            </button>
          </div>
        </header>
        <main id="portal-main" className="pt-content" tabIndex={-1}>
          {gate ?? (
            <Suspense fallback={<Skeleton rows={6} />}>
              <Outlet />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}
