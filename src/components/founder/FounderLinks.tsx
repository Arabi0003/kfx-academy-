import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';

const LINKS = [
  { to: '/founder/journey', title: 'Professional Journey', text: 'The stages of four years in the financial markets.' },
  { to: '/founder/experience', title: 'Trading Experience', text: 'The areas of the market he studies and teaches.' },
  { to: '/founder/vision', title: 'Brand and Vision', text: 'Leadership, community and the long-term ambition.' },
];

export default function FounderLinks() {
  return (
    <section className="section">
      <div className="container">
        <SectionHeading eyebrow="Explore the portfolio" title="Go deeper into the founder's story." />
        <ul className="programmes programmes--three">
          {LINKS.map((l, i) => (
            <li key={l.to}>
              <Reveal className="fill" delay={i * 0.08}>
                <Link to={l.to} className="programme">
                  <span className="programme__title">{l.title}</span>
                  <span className="programme__text">{l.text}</span>
                  <span className="programme__more">
                    Read more <ArrowRight size={16} aria-hidden="true" />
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
