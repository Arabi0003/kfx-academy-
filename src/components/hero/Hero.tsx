import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import Button from '../buttons/Button';
import HeroSlideshow from './HeroSlideshow';
import { SITE } from '../../data/site';
import { useIntroDone } from '../../hooks/useIntroDone';
import { useRotatingWords, useTypewriter } from '../../hooks/useTypewriter';
import { EASE } from '../../utils/motion';

interface HeadlineLine {
  pre: string;
  key: string;
  tone: 'gold' | 'cyan';
}

const LINES: HeadlineLine[] = [
  { pre: 'TRADE WITH ', key: 'DISCIPLINE.', tone: 'gold' },
  { pre: 'GROW WITH ', key: 'KNOWLEDGE.', tone: 'cyan' },
  { pre: 'BUILD WITH ', key: 'VISION.', tone: 'gold' },
];
const FULL_LINES = LINES.map((l) => l.pre + l.key);
const FULL_TEXT = FULL_LINES.join(' ');
const WORDS = ['Forex education', 'Smart Money Concepts', 'Market structure', 'Risk management', 'Trading psychology'] as const;

function TypedLine({ line, shown, cursor }: { line: HeadlineLine; shown: number; cursor: boolean }) {
  const typed = (line.pre + line.key).slice(0, shown);
  const typedPre = typed.slice(0, line.pre.length);
  const typedKey = typed.slice(line.pre.length);
  return (
    <span className="tw-line">
      <span className="tw-ghost" aria-hidden="true">
        {line.pre}
        <span className={`tone tone--${line.tone}`}>{line.key}</span>
      </span>
      <span className="tw-typed" aria-hidden="true">
        {typedPre}
        <span className={`tone tone--${line.tone}`}>{typedKey}</span>
        {cursor ? <span className="tw-cursor" /> : null}
      </span>
    </span>
  );
}

/** The hero carries no emblem and no portrait: background photographs, name, headline and actions only. */
export default function Hero() {
  const reduce = useReducedMotion();
  const ready = useIntroDone();
  const { visible, activeLine, done } = useTypewriter(FULL_LINES, ready, 46);
  const word = useRotatingWords(WORDS, done);

  const enter = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 22 },
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : 22 },
    transition: { duration: 0.9, delay, ease: EASE },
  });

  return (
    <section className="hero hero--slides" aria-labelledby="hero-title">
      <HeroSlideshow />
      <div className="hero__shade" aria-hidden="true" />

      <div className="container hero__inner">
        <div className="hero__copy">
          <motion.p className="hero__eyebrow" {...enter(0.1)}>
            Trading education · Mentorship · Community
          </motion.p>
          <motion.p className="hero__brand brand-font" {...enter(0.2)}>
            {SITE.name}
          </motion.p>
          <motion.p className="hero__tagline" {...enter(0.3)}>
            {SITE.tagline}
          </motion.p>

          <h1 id="hero-title" className="hero__title" aria-label={FULL_TEXT}>
            {LINES.map((line, i) => (
              <TypedLine key={line.key} line={line} shown={visible[i]} cursor={ready && i === activeLine && (!done || !reduce)} />
            ))}
          </h1>

          <p className="hero__typed" aria-hidden="true">
            <span>We teach </span>
            <strong>{word}</strong>
            <span className="tw-cursor tw-cursor--sm" />
          </p>
          <p className="sr-only">We teach forex education, Smart Money Concepts, market structure, risk management and trading psychology.</p>

          <motion.p className="hero__lede" {...enter(0.8)}>
            An academy built around trading education, market insights, mentorship, disciplined execution and collective growth.
          </motion.p>

          <motion.div className="btn-row" {...enter(0.95)}>
            <Button to="/about" size="lg" icon={<ArrowRight size={18} />}>
              Explore the Academy
            </Button>
            <Button to="/founder" size="lg" variant="secondary">
              Meet the Founder
            </Button>
          </motion.div>
        </div>
      </div>

      <a className="hero__scroll" href="#academy" aria-label="Scroll to the academy introduction">
        <span>Scroll</span>
        <ChevronDown size={18} />
      </a>
    </section>
  );
}
