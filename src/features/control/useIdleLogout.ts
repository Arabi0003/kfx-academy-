import { useEffect } from 'react';

/** Signs the user out after a period without any activity (session expiration). */
export function useIdleLogout(minutes: number, onIdle: () => void): void {
  useEffect(() => {
    let last = Date.now();
    const bump = () => {
      last = Date.now();
    };
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    for (const e of events) window.addEventListener(e, bump, { passive: true });
    const timer = window.setInterval(() => {
      if (Date.now() - last > minutes * 60000) onIdle();
    }, 30000);
    return () => {
      for (const e of events) window.removeEventListener(e, bump);
      window.clearInterval(timer);
    };
  }, [minutes, onIdle]);
}
