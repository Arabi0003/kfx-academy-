import { Link } from 'react-router-dom';
import { ArrowRight, Brain, GraduationCap, Newspaper, Radio, Users, Compass } from 'lucide-react';
import type { ReactNode } from 'react';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import { spotlightMove } from '../../hooks/useSpotlight';

interface Programme {
  icon: ReactNode;
  title: string;
  text: string;
  to: string;
}

const PROGRAMMES: Programme[] = [
  { icon: <GraduationCap size={24} />, title: 'Trading Education', text: 'A four-week beginner programme from forex basics to risk management.', to: '/education' },
  { icon: <Brain size={24} />, title: 'Methodology', text: 'Structure, levels, price action and Smart Money Concepts, explained visually.', to: '/methodology' },
  { icon: <Newspaper size={24} />, title: 'Market Insights', text: 'Short educational notes on liquidity, risk and trading psychology.', to: '/market-insights' },
  { icon: <Radio size={24} />, title: 'Free Daily Signals', text: 'Shared every day with the KFX Telegram community.', to: '/signals' },
  { icon: <Compass size={24} />, title: 'Mentorship', text: 'Guided growth built on patience, discipline and risk control.', to: '/mentorship' },
  { icon: <Users size={24} />, title: 'Community', text: 'Learn, discuss and stay accountable alongside other traders.', to: '/community' },
];

export default function Programmes() {
  return (
    <section id="programmes" className="section section--tint">
      <div className="container">
        <SectionHeading eyebrow="Programmes and Services" title="Everything the academy offers, in six places." lede="Each area has its own page with the full detail." />
        <ul className="programmes">
          {PROGRAMMES.map((p, i) => (
            <li key={p.to}>
              <Reveal className="fill" delay={(i % 3) * 0.07}>
                <Link to={p.to} className="programme" onPointerMove={spotlightMove}>
                  <span className="programme__icon">{p.icon}</span>
                  <span className="programme__title">{p.title}</span>
                  <span className="programme__text">{p.text}</span>
                  <span className="programme__more">
                    Learn more <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
