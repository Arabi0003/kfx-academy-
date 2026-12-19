import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import { Send } from 'lucide-react';
import Button from '../buttons/Button';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import { IMAGES } from '../../data/assets';
import { SOCIAL } from '../../data/site';

const PRINCIPLES = ['Education before execution', 'Patience over impulse', 'Discipline over emotion', 'Risk management in every decision', 'Continuous development'];

export default function Mentorship({ more = false }: SectionProps) {
  const img = IMAGES.mentorship;
  return (
    <section id="mentorship" className="section">
      <div className="container split">
        <Reveal className="split__media-wrap">
          <div className="portrait portrait--blue">
            <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" />
            <span className="portrait__tag glass">Mentorship with Khalifa</span>
          </div>
        </Reveal>
        <div>
          <SectionHeading eyebrow="Mentorship" title="Guided development, built on patience." lede="Mentorship at KFX focuses on the habits that outlast any single setup." />
          <Reveal delay={0.1}>
            <ul className="ticks ticks--gold">
              {PRINCIPLES.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div className="btn-row">
              <Button href={SOCIAL.telegram} size="lg" icon={<Send size={18} />}>Enquire on Telegram</Button>
            </div>
            <p className="fine">Message the academy on Telegram or WhatsApp to ask about mentorship.</p>
          </Reveal>
        </div>
        {more ? <MoreLink to="/mentorship" label="Learn about mentorship" /> : null}
      </div>
    </section>
  );
}
