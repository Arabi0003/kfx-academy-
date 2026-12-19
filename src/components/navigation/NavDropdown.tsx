import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { EASE } from '../../utils/motion';
import { isNavActive } from '../../data/navigation';
import type { NavItem } from '../../data/navigation';

interface Props {
  label: string;
  items: NavItem[];
  align?: 'left' | 'right';
  pill?: boolean;
}

/** Click to slide the menu down; click again, press Escape or click outside to close it. */
export default function NavDropdown({ label, items, align = 'left', pill = false }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const { pathname } = useLocation();
  const close = useCallback(() => setOpen(false), []);
  const active = items.some((i) => isNavActive(i, pathname));

  useClickOutside(ref, close, open);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="dd" ref={ref}>
      <button
        type="button"
        className={`nav__link dd__trigger ${pill ? 'dd__trigger--pill' : ''} ${active && !pill ? 'is-active' : ''} ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        <ChevronDown size={16} className={`dd__chev ${open ? 'is-open' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="panel"
            id={panelId}
            className={`dd__panel ${align === 'right' ? 'dd__panel--right' : ''}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <ul>
              {items.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`dd__item ${isNavActive(item, pathname) ? 'is-active' : ''}`}
                    aria-current={isNavActive(item, pathname) ? 'page' : undefined}
                    onClick={close}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
