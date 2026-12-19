import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import { IMAGES } from '../../data/assets';
import { SITE } from '../../data/site';

export default function AboutStory() {
  const img = IMAGES.kaftan;
  return (
    <section id="story" className="section">
      <div className="container split">
        <Reveal className="split__media-wrap">
          <div className="portrait portrait--gold">
            <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" />
            <span className="portrait__tag glass">{SITE.shortName}</span>
          </div>
        </Reveal>
        <div>
          <SectionHeading eyebrow="Our Story" title="Built by a trader, for traders who want to learn properly." />
          <Reveal delay={0.1}>
            <p className="body-copy">
              KFX Elite Trading Academy was founded by {SITE.founder} ({SITE.founderAlias}), who brings four years of experience in the financial markets and a belief that trading is a skill learned through discipline, patience and honest review.
            </p>
            <p className="body-copy">
              The academy brings education, market insights, mentorship and a growing Telegram community together in one place, so that learning never has to be done alone.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
