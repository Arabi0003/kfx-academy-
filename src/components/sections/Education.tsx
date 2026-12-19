import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import { useCallback, useState } from 'react';
import { Activity, Brain, TrendingUp, Compass, GraduationCap, Radio, ShieldCheck, Users, ZoomIn } from 'lucide-react';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import Lightbox from '../common/Lightbox';
import ServiceCard from '../cards/ServiceCard';
import WeekCard from '../cards/WeekCard';
import { IMAGES } from '../../data/assets';

const FACTS = ['4 weeks', '3 classes a week', 'Mon · Wed · Fri', '7:00 – 8:30 PM WAT', 'Beginners'];

const WEEKS = [
  {
    week: 1, title: 'Trading Fundamentals', accent: '#a9770a',
    topics: [
      { day: 'Mon', topic: 'Introduction to Forex' },
      { day: 'Wed', topic: 'Understanding the Market' },
      { day: 'Fri', topic: 'Trading Platforms' },
    ],
  },
  {
    week: 2, title: 'Technical Analysis', accent: '#1f6bff',
    topics: [
      { day: 'Mon', topic: 'Market Structure' },
      { day: 'Wed', topic: 'Support & Resistance' },
      { day: 'Fri', topic: 'Candlestick Patterns' },
    ],
  },
  {
    week: 3, title: 'Smart Money Concepts (SMC)', accent: '#0e7490',
    topics: [
      { day: 'Mon', topic: 'Liquidity' },
      { day: 'Wed', topic: 'Order Blocks & FVGs' },
      { day: 'Fri', topic: 'BOS & CHoCH' },
    ],
  },
  {
    week: 4, title: 'Risk Management & Execution', accent: '#6d4fd6',
    topics: [
      { day: 'Mon', topic: 'Risk Management' },
      { day: 'Wed', topic: 'Trading Strategies' },
      { day: 'Fri', topic: 'Live Chart Practice' },
    ],
  },
];

const STRUCTURE = [
  { time: '7:00 – 7:15', what: 'Review and recap' },
  { time: '7:15 – 7:45', what: 'Main lesson' },
  { time: '7:45 – 8:15', what: 'Live chart analysis and practical examples' },
  { time: '8:15 – 8:30', what: 'Questions and assignments' },
];

const OUTCOMES = [
  'Understand basic forex terminology',
  'Read charts and identify market structure',
  'Recognise liquidity, order blocks and fair value gaps',
  'Apply basic risk-management principles',
  'Practise a trading strategy on a demo account',
];

const SERVICES = [
  { icon: <GraduationCap size={24} />, title: 'Forex Trading Education', text: 'Structured lessons that take beginners from currency pairs and pips to market structure and execution.' },
  { icon: <Radio size={24} />, title: 'Free Daily Trading Signals', text: 'Shared every day through the KFX Telegram community.' },
  { icon: <Activity size={24} />, title: 'Market Analysis', text: 'Observations on how price is behaving around key levels and sessions.' },
  { icon: <TrendingUp size={24} />, title: 'Technical Analysis', text: 'Reading charts: structure, levels, trendlines and candlestick behaviour.' },
  { icon: <Compass size={24} />, title: 'Trading Mentorship', text: 'Guided development with a focus on patience, process and accountability.' },
  { icon: <Brain size={24} />, title: 'Trading Psychology', text: 'Managing fear, greed and impatience so the plan survives real conditions.' },
  { icon: <ShieldCheck size={24} />, title: 'Risk Management', text: 'Stop-loss placement, position sizing and risk-to-reward planning.' },
  { icon: <Users size={24} />, title: 'Community Development', text: 'A space to learn, share knowledge and grow collectively.' },
];

export default function Education({ more = false }: SectionProps) {
  const [zoom, setZoom] = useState(false);
  const close = useCallback(() => setZoom(false), []);
  const img = IMAGES.timetable;

  return (
    <section id="education" className="section">
      <div className="container">
        <SectionHeading
          eyebrow="Trading Education"
          title="Structured education, from the very first lesson."
          lede="Our beginner programme is a four-week journey that builds knowledge, discipline and consistency step by step."
        />

        <Reveal>
          <ul className="facts" aria-label="Beginner programme at a glance">
            {FACTS.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Reveal>

        <div className="edu">
          <div className="edu__main">
            <div className="weeks">
              {WEEKS.map((w) => (
                <WeekCard key={w.week} {...w} />
              ))}
            </div>

            <div className="edu__info">
              <Reveal className="fill">
                <div className="info-card glass">
                  <h3>Each class · 90 minutes</h3>
                  <ul className="structure">
                    {STRUCTURE.map((s) => (
                      <li key={s.time}>
                        <span>{s.time}</span>
                        {s.what}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
              <Reveal className="fill" delay={0.1}>
                <div className="info-card glass">
                  <h3>By the end of week four</h3>
                  <ul className="ticks">
                    {OUTCOMES.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>

            <Reveal>
              <p className="callout">
                <strong>Important:</strong> the goal is to build knowledge, discipline and consistency, not to promise profits. Beginners should practise on demo accounts before risking real money.
              </p>
            </Reveal>
          </div>

          <Reveal className="edu__figure-wrap" delay={0.1}>
            <figure className="edu__figure">
              <button type="button" className="edu__zoom" onClick={() => setZoom(true)} aria-label="Enlarge the beginner class timetable">
                <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" />
                <span className="edu__zoom-hint"><ZoomIn size={16} /> Tap to enlarge</span>
              </button>
              <figcaption>Official KFX Elite Trading beginner class timetable.</figcaption>
            </figure>
          </Reveal>
        </div>

        <Lightbox open={zoom} onClose={close} src={img.src} alt={img.alt} />

        <div className="offer">
          <SectionHeading eyebrow="What We Offer" title="Everything the academy does, in one place." />
          <div className="services">
            {SERVICES.map((s, i) => (
              <ServiceCard key={s.title} index={i} {...s} />
            ))}
          </div>
        </div>
        {more ? <MoreLink to="/education" label="See the full programme" /> : null}
      </div>
    </section>
  );
}
