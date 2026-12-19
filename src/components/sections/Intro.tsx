import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import { BookOpen, Target, Users } from 'lucide-react';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import { SITE } from '../../data/site';

const COMMITMENTS = [
  { icon: <BookOpen size={22} />, title: 'Learn', text: 'Structured forex education from the fundamentals upward.' },
  { icon: <Target size={22} />, title: 'Practise', text: 'Demo-first execution, journaling and honest review.' },
  { icon: <Users size={22} />, title: 'Grow', text: 'A community that shares knowledge and keeps a standard.' },
];

export default function Intro({ more = false }: SectionProps) {
  return (
    <section id="academy" className="section">
      <div className="container intro">
        <div>
          <SectionHeading eyebrow="The Academy" title="An academy built for traders who take the craft seriously." />
          <Reveal delay={0.1}>
            <p className="body-copy">
              KFX Elite Trading Academy is a trading education brand and community founded by {SITE.founder}, known as {SITE.founderAlias}. It exists to help traders understand how markets move, build the discipline to act on that knowledge, and grow inside a community that values process over noise.
            </p>
            <p className="body-copy">
              We teach, share market insights and mentor, always with one principle first: protect your capital and build skill before expecting results.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.15} className="fill">
          <aside className="intro__panel glass" aria-label="Our commitment">
            <p className="eyebrow">Our commitment</p>
            <ul>
              {COMMITMENTS.map((c) => (
                <li key={c.title}>
                  <span className="intro__icon">{c.icon}</span>
                  <span>
                    <strong>{c.title}</strong>
                    <small>{c.text}</small>
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </Reveal>
        {more ? <MoreLink to="/about" label="About the academy" /> : null}
      </div>
    </section>
  );
}
