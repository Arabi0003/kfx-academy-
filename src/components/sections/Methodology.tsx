import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import SectionHeading from '../common/SectionHeading';
import Reveal from '../common/Reveal';
import MethodDiagram from './MethodDiagram';
import type { MethodId } from './MethodDiagram';
import { EASE } from '../../utils/motion';

interface Method {
  id: MethodId;
  label: string;
  title: string;
  text: string;
}

const METHODS: Method[] = [
  { id: 'structure', label: 'Market Structure', title: 'Market Structure', text: 'The sequence of swing highs and lows. Higher highs and higher lows suggest an uptrend; lower highs and lower lows suggest a downtrend. It is the first thing we read on any chart.' },
  { id: 'snr', label: 'Support & Resistance', title: 'Support and Resistance (SNR)', text: 'Price levels where the market has previously paused or reversed. They frame context, entries and, most importantly, where an idea is invalidated.' },
  { id: 'trendlines', label: 'Trendlines', title: 'Trendlines', text: 'Lines drawn through swing lows or highs that visualise direction and momentum, and highlight areas where price may react.' },
  { id: 'priceaction', label: 'Price Action', title: 'Price Action', text: 'Reading raw price and candle behaviour, such as rejection, momentum and engulfing patterns, instead of relying on lagging tools.' },
  { id: 'smc', label: 'Smart Money Concepts', title: 'Smart Money Concepts (SMC)', text: 'A framework for reading the footprints larger participants may leave: liquidity pools, order blocks, fair value gaps and shifts in structure such as BOS and CHoCH.' },
  { id: 'ta', label: 'Technical Analysis', title: 'Technical Analysis', text: 'The study of charts, patterns and indicators to weigh probabilities, never certainties. It supports a plan; it does not replace risk management.' },
];

export default function Methodology({ more = false }: SectionProps) {
  const [active, setActive] = useState<MethodId>('structure');
  const reduce = useReducedMotion();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const current = METHODS.find((m) => m.id === active) ?? METHODS[0];

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % METHODS.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - 1 + METHODS.length) % METHODS.length;
    else return;
    e.preventDefault();
    setActive(METHODS[next].id);
    tabRefs.current[METHODS[next].id]?.focus();
  };

  return (
    <section id="methodology" className="section section--tint">
      <div className="container">
        <SectionHeading
          eyebrow="Trading Methodology"
          title="The tools we teach, explained visually."
          lede="Tap a concept to see a simple illustration. These diagrams are teaching aids, not trade signals."
        />
        <div className="method">
          <div className="method__tabs" role="tablist" aria-label="Trading methodologies" aria-orientation="vertical">
            {METHODS.map((m, i) => (
              <button
                key={m.id}
                ref={(el) => {
                  tabRefs.current[m.id] = el;
                }}
                role="tab"
                id={`tab-${m.id}`}
                type="button"
                aria-selected={active === m.id}
                aria-controls="method-panel"
                tabIndex={active === m.id ? 0 : -1}
                className={`method__tab ${active === m.id ? 'is-active' : ''}`}
                onClick={() => setActive(m.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <Reveal className="fill">
            <motion.div
              key={current.id}
              id="method-panel"
              role="tabpanel"
              aria-labelledby={`tab-${current.id}`}
              className="method__panel glass"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <MethodDiagram id={current.id} label={`Illustration of ${current.title}`} />
              <h3>{current.title}</h3>
              <p>{current.text}</p>
            </motion.div>
          </Reveal>
        </div>
        <Reveal>
          <p className="fine">No methodology guarantees profitability. Trading involves substantial risk of loss.</p>
        </Reveal>
        {more ? <MoreLink to="/methodology" label="Explore the methodology" /> : null}
      </div>
    </section>
  );
}
