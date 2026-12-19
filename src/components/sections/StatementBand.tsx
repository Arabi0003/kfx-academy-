import Reveal from '../common/Reveal';
import { IMAGES } from '../../data/assets';
import { SITE } from '../../data/site';

export default function StatementBand() {
  const img = IMAGES.blueKaftan;
  return (
    <section className="band" aria-label="Personal brand statement">
      <img className="band__img" src={img.src} alt="" aria-hidden="true" width={img.width} height={img.height} loading="lazy" decoding="async" />
      <div className="band__shade" aria-hidden="true" />
      <div className="container band__inner">
        <Reveal>
          <p className="eyebrow">Personal brand</p>
          <p className="band__text brand-font">{SITE.statement}</p>
        </Reveal>
      </div>
    </section>
  );
}
