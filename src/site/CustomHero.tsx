import { ArrowRight, ChevronDown } from 'lucide-react';
import HeroSlideshow from '../components/hero/HeroSlideshow';
import { SITE } from '../data/site';
import { useIntroDone } from '../hooks/useIntroDone';
import { safeUrl } from './blocks';
import { settingNumber, settingText } from './runtime';
import type { SiteRuntime } from './runtime';
import { Link } from 'react-router-dom';

interface Line {
  pre: string;
  key: string;
  tone: 'gold' | 'cyan';
}

function readLines(raw: unknown): Line[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((x) => (typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : {}))
    .map((x) => ({ pre: typeof x.pre === 'string' ? x.pre.slice(0, 60) : '', key: typeof x.key === 'string' ? x.key.slice(0, 40) : '', tone: x.tone === 'cyan' ? ('cyan' as const) : ('gold' as const) }))
    .filter((l) => l.pre || l.key)
    .slice(0, 4);
}

function Cta({ label, url, secondary }: { label: string; url: string; secondary?: boolean }) {
  const safe = safeUrl(url);
  if (!label || !safe) return null;
  const cls = `btn btn--${secondary ? 'secondary' : 'primary'} btn--lg`;
  const inner = (
    <>
      <span className="btn__label">{label}</span>
      {secondary ? null : (
        <span className="btn__icon" aria-hidden="true">
          <ArrowRight size={18} />
        </span>
      )}
    </>
  );
  return safe.startsWith('/') ? (
    <Link className={cls} to={safe}>
      {inner}
    </Link>
  ) : (
    <a className={cls} href={safe} target="_blank" rel="noopener noreferrer">
      {inner}
    </a>
  );
}

/** Hero text, headline and buttons managed from the control centre (no typing animation). */
export default function CustomHero({ rt }: { rt: SiteRuntime }) {
  const ready = useIntroDone();
  const lines = readLines(rt.settings.hero_lines);
  const overlay = Math.min(1, Math.max(0.2, settingNumber(rt, 'hero_overlay', 65) / 65));
  const eyebrow = settingText(rt, 'hero_eyebrow');
  const brand = settingText(rt, 'hero_brand') || SITE.name;
  return (
    <section className="hero hero--slides" aria-labelledby="hero-title">
      <HeroSlideshow />
      <div className="hero__shade" aria-hidden="true" style={{ opacity: overlay }} />
      <div className="container hero__inner">
        <div className="hero__copy" style={{ opacity: ready ? 1 : 0, transition: 'opacity 0.9s ease' }}>
          {eyebrow ? <p className="hero__eyebrow">{eyebrow}</p> : null}
          <p className="hero__brand brand-font">{brand}</p>
          <h1 id="hero-title" className="hero__title">
            {lines.map((l, i) => (
              <span key={i} className="tw-line">
                {l.pre}
                <span className={`tone tone--${l.tone}`}>{l.key}</span>
              </span>
            ))}
          </h1>
          {settingText(rt, 'hero_lede') ? <p className="hero__lede">{settingText(rt, 'hero_lede')}</p> : null}
          <div className="btn-row">
            <Cta label={settingText(rt, 'hero_cta1_label')} url={settingText(rt, 'hero_cta1_url')} />
            <Cta label={settingText(rt, 'hero_cta2_label')} url={settingText(rt, 'hero_cta2_url')} secondary />
          </div>
        </div>
      </div>
      <a className="hero__scroll" href="#academy" aria-label="Scroll to the academy introduction">
        <span>Scroll</span>
        <ChevronDown size={18} />
      </a>
    </section>
  );
}
