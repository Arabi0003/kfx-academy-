import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import Button from '../buttons/Button';
import NavDropdown from './NavDropdown';
import MobileMenu from './MobileMenu';
import { LOGO } from '../../data/assets';
import { NAV_DESKTOP_GROUPS, NAV_LOGIN } from '../../data/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useLockBody } from '../../hooks/useLockBody';
import { useScrolled } from '../../hooks/useScrolled';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const scrolled = useScrolled(24);
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const close = useCallback(() => setOpen(false), []);
  useLockBody(open);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <header className={`nav ${scrolled || open ? 'nav--solid' : ''}`}>
      <div className="nav__bar container">
        <Link to="/" className="nav__brand" aria-label="KFX Elite Trading Academy, home">
          <img src={LOGO.small} width={52} height={Math.round(52 / LOGO.aspect)} alt="" />
          <span className="nav__name brand-font">
            <b>KFX</b> <span>ELITE</span>
            <span className="nav__name-full"> TRADING ACADEMY</span>
          </span>
        </Link>

        <nav className="nav__links" aria-label="Primary">
          {NAV_DESKTOP_GROUPS.map((group) => (
            <NavDropdown key={group.label} label={group.label} items={group.items} />
          ))}
        </nav>

        <div className="nav__actions">
          <div className="nav__auth">
            {user ? (
              <>
                <Button to="/account" size="sm" variant="secondary">
                  Account
                </Button>
                <button type="button" className="nav__signout" aria-label="Sign out" onClick={() => void signOut()}>
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <NavDropdown label="Login" items={NAV_LOGIN} align="right" pill />
            )}
          </div>
          <button
            type="button"
            className="nav__toggle"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <MobileMenu open={open} onClose={close} />
    </header>
  );
}
