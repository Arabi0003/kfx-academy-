import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import { Send } from 'lucide-react';
import Button from '../buttons/Button';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import SocialLinks from '../common/SocialLinks';
import { IMAGES } from '../../data/assets';
import { SOCIAL } from '../../data/site';

export default function Community({ more = false }: SectionProps) {
  const img = IMAGES.community;
  return (
    <section id="community" className="section section--tint">
      <div className="container">
        <Reveal>
          <div className="community glass">
            <div className="community__copy">
              <SectionHeading eyebrow="Community" title="A community built to grow together." lede="Learn, share knowledge and build discipline alongside traders who hold each other to a standard. Daily signals, discussion and education all live in the KFX Telegram community." />
              <div className="btn-row">
                <Button href={SOCIAL.telegram} size="lg" icon={<Send size={18} />}>Join the Community</Button>
              </div>
              <p className="community__follow">Follow the academy</p>
              <SocialLinks />
            </div>
            <div className="community__media">
              <img src={img.src} alt={img.alt} width={img.width} height={img.height} loading="lazy" decoding="async" />
            </div>
          </div>
        </Reveal>
        {more ? <MoreLink to="/community" label="Visit the community page" /> : null}
      </div>
    </section>
  );
}
