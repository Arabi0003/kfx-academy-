import { ArrowRight } from 'lucide-react';
import Button from '../buttons/Button';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import { IMAGES } from '../../data/assets';
import { SITE } from '../../data/site';
import type { SectionProps } from '../../types';

export default function FounderIntro({ more = false }: SectionProps) {
  const img = IMAGES.founder;
  return (
    <section id="founder" className="section section--tint">
      <div className="container split split--reverse">
        <Reveal className="split__media-wrap">
          <div className="portrait portrait--gold">
            <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" />
            <span className="portrait__tag glass">Founder · {SITE.founderAlias}</span>
          </div>
        </Reveal>
        <div>
          <SectionHeading eyebrow="The Founder" title="Abubakar Abdullahi Balami, known as Khalifa." />
          <Reveal delay={0.1}>
            <p className="body-copy">
              Born and raised in Maiduguri, Nigeria, Khalifa studied Environmental Biology at the University of Maiduguri. With four years in the financial markets, he founded KFX Elite Trading Academy to create a place where traders can learn, share knowledge and grow with discipline.
            </p>
            <blockquote className="statement">{SITE.statement}</blockquote>
            {more ? (
              <div className="btn-row">
                <Button to="/founder" size="lg" icon={<ArrowRight size={18} />}>Explore the Founder Portfolio</Button>
              </div>
            ) : null}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
