import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { HERO_SLIDES } from '../../data/heroSlides';
import { useHeroSlides } from '../../site/useHeroSlides';
import type { HeroSlideShape } from '../../site/useHeroSlides';
import { useIntroDone } from '../../hooks/useIntroDone';


/**
 * Cinematic background slideshow.
 * - Only the visible slide, the one fading out and the next one are in the page at any time.
 * - The next image starts loading only after the current one has loaded.
 * - A slide never fades in before it has finished loading, so there are no flashes.
 */
function HeroSlideshowInner({ slides, slideMs, transition }: { slides: readonly HeroSlideShape[]; slideMs: number; transition: string }) {
  const reduce = useReducedMotion();
  const ready = useIntroDone();
  const count = slides.length;
  const [shown, setShown] = useState(0);
  const [target, setTarget] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [tick, setTick] = useState(0);

  const next = (target + 1) % count;

  // Fade to the requested slide only once its image is ready.
  useEffect(() => {
    if (target !== shown && loaded.includes(target)) {
      setLeaving(shown);
      setShown(target);
    }
  }, [target, shown, loaded]);

  // Remove the outgoing slide after its fade has finished.
  useEffect(() => {
    if (leaving === null) return;
    const t = window.setTimeout(() => setLeaving(null), 2400);
    return () => window.clearTimeout(t);
  }, [leaving]);

  // Automatic rotation.
  useEffect(() => {
    if (reduce || !ready || count < 2) return;
    if (shown !== target || !loaded.includes(next)) return;
    const t = window.setTimeout(() => {
      if (document.visibilityState === 'visible') setTarget(next);
      else setTick((v) => v + 1);
    }, slideMs);
    return () => window.clearTimeout(t);
  }, [reduce, ready, count, shown, target, next, loaded, tick, slideMs]);

  useEffect(() => {
    const onVisible = () => setTick((v) => v + 1);
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const mounted = useMemo(() => {
    const set = new Set<number>([shown, target]);
    if (leaving !== null) set.add(leaving);
    if (!reduce && loaded.includes(shown)) set.add(next);
    return set;
  }, [shown, target, leaving, next, loaded, reduce]);

  const markLoaded = (i: number) => setLoaded((prev) => (prev.includes(i) ? prev : [...prev, i]));

  return (
    <>
      <div className="hero__slides" aria-hidden="true" data-transition={transition}>
        {slides.map((slide, i) =>
          mounted.has(i) ? (
            <img
              key={slide.id}
              className={`slide ${i === shown ? 'is-active' : ''}`}
              src={slide.sm}
              srcSet={`${slide.sm} 900w, ${slide.lg} 1800w`}
              sizes="100vw"
              alt=""
              decoding="async"
              style={{ objectPosition: slide.position }}
              onLoad={() => markLoaded(i)}
              {...(i === 0 ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
            />
          ) : null,
        )}
      </div>
      {!reduce && count > 1 ? (
        <div className="hero__dots" role="group" aria-label="Choose a background photograph">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              className={`hero__dot ${i === target ? 'is-active' : ''}`}
              aria-label={`Show photograph ${i + 1} of ${count}`}
              aria-current={i === target}
              onClick={() => setTarget(i)}
            >
              <span />
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

/** Uses the images managed in the control centre when there are active ones, otherwise the images built into the site. */
export default function HeroSlideshow() {
  const { slides, intervalMs, transition, source } = useHeroSlides(HERO_SLIDES);
  return <HeroSlideshowInner key={source} slides={slides} slideMs={intervalMs} transition={transition} />;
}
