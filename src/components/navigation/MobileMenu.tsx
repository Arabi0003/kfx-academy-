import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, LogOut } from 'lucide-react';
import Button from '../buttons/Button';
import SocialLinks from '../common/SocialLinks';
import { NAV_DESKTOP_GROUPS, isNavActive } from '../../data/navigation';
import { useAuth } from '../../hooks/useAuth';
import { EASE } from '../../utils/motion';

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Slides down from the bar. Each section (Home, Academy, Community, Founder) opens on tap, one at a time. */
export default function MobileMenu({ open, onClose }: Props) {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const [group, setGroup] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setGroup(null);
      return;
    }
    const current = NAV_DESKTOP_GROUPS.find((g) => g.items.some((i) => isNavActive(i, pathname)));
    setGroup(current && pathname !== '/' ? current.label : null);
  }, [open, pathname]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.button
          key="backdrop"
          type="button"
          className="mmenu__backdrop"
          aria-label="Close menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          onClick={onClose}
        />
      ) : null}
      {open ? (
        <motion.div
          key="menu"
          id="mobile-menu"
          className="mmenu"
          initial={{ height: 0 }}
          animate={{ height: 'auto' }}
          exit={{ height: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <div className="mmenu__inner">
            <nav aria-label="Mobile">
              {NAV_DESKTOP_GROUPS.map((g) => {
                const expanded = group === g.label;
                const panelId = `mm-${g.label.toLowerCase()}`;
                return (
                  <div className="mmacc" key={g.label}>
                    <button
                      type="button"
                      className={`mmacc__btn ${expanded ? 'is-open' : ''}`}
                      aria-expanded={expanded}
                      aria-controls={panelId}
                      onClick={() => setGroup(expanded ? null : g.label)}
                    >
                      <span>{g.label}</span>
                      <ChevronDown size={20} className="mmacc__chev" aria-hidden="true" />
                    </button>
                    <AnimatePresence initial={false}>
                      {expanded ? (
                        <motion.ul
                          key="list"
                          id={panelId}
                          className="mmacc__list"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.38, ease: EASE }}
                        >
                          {g.items.map((item) => (
                            <li key={item.to}>
                              <NavLink
                                to={item.to}
                                end={item.end}
                                className={({ isActive }) => `mmenu__link mmacc__link ${isActive ? 'is-active' : ''}`}
                                onClick={onClose}
                              >
                                {item.label}
                              </NavLink>
                            </li>
                          ))}
                        </motion.ul>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              })}
            </nav>

            <div className="mmenu__auth">
              {user ? (
                <>
                  <Button to="/account" size="lg" variant="secondary" onClick={onClose}>
                    My account
                  </Button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--lg"
                    onClick={() => {
                      void signOut();
                      onClose();
                    }}
                  >
                    <span className="btn__label">Sign out</span>
                    <span className="btn__icon" aria-hidden="true"><LogOut size={18} /></span>
                  </button>
                </>
              ) : (
                <>
                  <Button to="/login" size="lg" variant="ghost" onClick={onClose}>
                    Login
                  </Button>
                  <Button to="/sign-up" size="lg" onClick={onClose}>
                    Sign up
                  </Button>
                </>
              )}
            </div>

            <div className="mmenu__social">
              <p>Follow the academy</p>
              <SocialLinks labels={false} />
              <Link to="/contact" className="mmenu__contact" onClick={onClose}>
                Need help? Contact us
              </Link>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
