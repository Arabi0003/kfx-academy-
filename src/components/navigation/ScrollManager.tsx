import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scrolls to the #hash target (or the top) on every navigation, including repeated clicks. */
export default function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth';
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        const id = window.requestAnimationFrame(() => el.scrollIntoView({ behavior, block: 'start' }));
        return () => window.cancelAnimationFrame(id);
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash, key]);
  return null;
}
