import { ArrowRight, Send } from 'lucide-react';
import Button from '../buttons/Button';
import Reveal from '../common/Reveal';
import SplitHeading from '../common/SplitHeading';
import { LOGO } from '../../data/assets';
import { SOCIAL } from '../../data/site';

export default function FinalCta() {
  return (
    <section id="join" className="section final">
      <div className="container">
        <div className="final__panel glass">
          <img className="final__mark" src={LOGO.src} alt="" aria-hidden="true" width={900} height={Math.round(900 / LOGO.aspect)} loading="lazy" decoding="async" />
          <Reveal>
            <p className="eyebrow">Begin</p>
          </Reveal>
          <SplitHeading text="YOUR TRADING JOURNEY STARTS WITH THE RIGHT MINDSET." className="h2 final__title" />
          <Reveal delay={0.1}>
            <p className="lede">Learn the market. Master your strategy. Trade with discipline.</p>
            <div className="btn-row btn-row--center">
              <Button to="/about" size="lg" icon={<ArrowRight size={18} />}>Explore the Academy</Button>
              <Button href={SOCIAL.telegram} size="lg" variant="secondary" icon={<Send size={18} />}>Join the Community</Button>
              <Button to="/mentorship" size="lg" variant="ghost">Learn About Mentorship</Button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
