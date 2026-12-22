import { useEffect, useMemo, useState } from 'react';
import { settingNumber, settingText, useSiteRuntime } from './runtime';

export interface HeroSlideShape {
  id: string | number;
  sm: string;
  lg: string;
  position: string;
}

const MOBILE = '(max-width: 767px)';

function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(MOBILE).matches : false));
  useEffect(() => {
    const mq = window.matchMedia(MOBILE);
    const on = () => setMobile(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return mobile;
}

/** Uses the slides managed in the control centre when there are active ones, otherwise the slides built into the site. */
export function useHeroSlides(fallback: readonly HeroSlideShape[]): { slides: readonly HeroSlideShape[]; intervalMs: number; transition: string; source: string } {
  const rt = useSiteRuntime();
  const mobile = useIsMobile();
  return useMemo(() => {
    const interval = Math.min(20000, Math.max(3000, settingNumber(rt, 'hero_interval_ms', 7000)));
    const transition = ['fade', 'slow', 'none'].includes(settingText(rt, 'hero_transition')) ? settingText(rt, 'hero_transition') : 'fade';
    if (rt && rt.slides.length > 0) {
      return {
        slides: rt.slides.map((s) => ({ id: s.id, sm: s.url, lg: s.url, position: mobile ? s.mobile : s.desktop })),
        intervalMs: interval,
        transition,
        source: 'cms',
      };
    }
    return { slides: fallback, intervalMs: rt ? interval : 7000, transition, source: 'static' };
  }, [rt, mobile, fallback]);
}
