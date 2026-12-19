import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LOGO } from '../../data/assets';
import { SITE } from '../../data/site';
import { introSeen, markIntroDone } from '../../utils/intro';
import { EASE } from '../../utils/motion';

const MAX_MS = 2600; // hard ceiling, visitors are never kept waiting longer
const WORDS = SITE.name.split(' ');

/**
 * Brand reveal: the emblem sharpens out of the dark while a gold ring and a blue ring draw around it,
 * the academy name appears letter by letter, then two curtains part to reveal the site.
 * Shown once per visit and only when a visit starts on the homepage.
 */
export default function Preloader() {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(() => !introSeen() && window.location.pathname === '/');

  const finish = useCallback(() => {
    markIntroDone();
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) {
      if (!introSeen()) markIntroDone();
      return;
    }
    document.documentElement.classList.add('is-loading');
    const timer = window.setTimeout(finish, reduce ? 1100 : MAX_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('is-loading');
    };
  }, [visible, reduce, finish]);

  let letter = 0;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="pre"
          className="pre"
          role="status"
          aria-label="Loading KFX Elite Trading Academy"
          exit={{ opacity: 1 }}
          transition={{ duration: 1 }}
          onClick={finish}
        >
          <motion.div className="pre__half pre__half--top" exit={{ y: '-101%' }} transition={{ duration: 0.9, ease: EASE }} />
          <motion.div className="pre__half pre__half--bottom" exit={{ y: '101%' }} transition={{ duration: 0.9, ease: EASE }} />

          <motion.div className="pre__content" exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.45 }}>
            <div className="pre__glow" aria-hidden="true" />
            <div className="pre__mark">
              {reduce ? null : (
                <svg className="pre__rings" viewBox="0 0 200 200" aria-hidden="true">
                  <defs>
                    <linearGradient id="preGold" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#f9e2a0" />
                      <stop offset="0.5" stopColor="#e2b24a" />
                      <stop offset="1" stopColor="#a47a1c" />
                    </linearGradient>
                    <linearGradient id="preBlue" x1="1" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#22d3ee" />
                      <stop offset="1" stopColor="#1f6bff" />
                    </linearGradient>
                  </defs>
                  <circle cx="100" cy="100" r="96" fill="none" stroke="url(#preGold)" strokeWidth="1.6" strokeLinecap="round" pathLength={1} className="pre__ring" style={{ animationDuration: '1.5s' }} />
                  <circle cx="100" cy="100" r="89" fill="none" stroke="url(#preBlue)" strokeWidth="1" strokeLinecap="round" pathLength={1} className="pre__ring pre__ring--b" style={{ animationDuration: '1.6s', animationDelay: '0.2s' }} />
                </svg>
              )}
              <motion.img
                className="pre__logo"
                src={LOGO.src}
                alt=""
                width={900}
                height={Math.round(900 / LOGO.aspect)}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.82, filter: 'blur(14px)' }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ duration: reduce ? 0.6 : 1.1, delay: reduce ? 0 : 0.3, ease: EASE }}
              />
            </div>

            <p className="pre__name brand-font" aria-hidden="true">
              {WORDS.map((word) => (
                <span className="pre__word" key={word}>
                  {word.split('').map((ch) => {
                    const idx = letter++;
                    return (
                      <motion.span
                        key={`${word}-${idx}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: reduce ? 0.2 : 1.35 + idx * 0.032, duration: 0.45, ease: EASE }}
                      >
                        {ch}
                      </motion.span>
                    );
                  })}
                </span>
              ))}
            </p>
            <motion.span
              className="pre__rule"
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, delay: reduce ? 0.3 : 2.0, ease: EASE }}
            />
            <motion.p
              className="pre__tag"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: reduce ? 0.4 : 2.1 }}
            >
              {SITE.tagline}
            </motion.p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
