import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import PartnerCard from '../cards/PartnerCard';
import { IMAGES } from '../../data/assets';
import { SHOW_FUNDEDNEXT_PHOTO } from '../../data/site';

const PARTNERS = [
  { name: 'HFM Markets', kind: 'Online trading broker', accent: '#1f6bff' },
  { name: 'Exness Ltd.', kind: 'Online trading broker', accent: '#e2b24a' },
  { name: 'FundedNext Prop Firm', kind: 'Proprietary trading firm', accent: '#22d3ee' },
];

export default function Partnerships({ more = false }: SectionProps) {
  const img = IMAGES.fundednext;
  return (
    <section id="partnerships" className="section">
      <div className="container">
        <SectionHeading eyebrow="Professional Partnerships" title="Professional relationships behind the academy." lede="The founder maintains professional relationships with the platforms below. Names are shown as text only." />
        <div className="partners">
          {PARTNERS.map((p, i) => (
            <PartnerCard key={p.name} index={i} {...p} />
          ))}
        </div>
        {SHOW_FUNDEDNEXT_PHOTO ? (
          <Reveal>
            <figure className="event">
              <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" />
              <figcaption>Khalifa at a FundedNext event.</figcaption>
            </figure>
          </Reveal>
        ) : null}
        <p className="fine">Listing a company does not imply endorsement, sponsorship or any exclusive affiliation. Always read each provider’s terms and risk disclosures.</p>
        {more ? <MoreLink to="/partnerships" label="View partnerships" /> : null}
      </div>
    </section>
  );
}
