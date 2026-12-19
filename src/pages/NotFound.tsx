import { Home as HomeIcon, Send } from 'lucide-react';
import Button from '../components/buttons/Button';
import Reveal from '../components/common/Reveal';
import { LOGO } from '../data/assets';
import { SOCIAL } from '../data/site';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotFound() {
  usePageMeta({ title: 'Page not found | KFX Elite Trading Academy', description: 'This page does not exist.', path: '/404' });
  return (
    <section className="soon">
      <div className="container soon__inner">
        <Reveal>
          <img className="soon__logo" src={LOGO.small} alt={LOGO.alt} width={120} height={Math.round(120 / LOGO.aspect)} />
          <p className="eyebrow">Not found</p>
          <h1 className="h2">This page does not exist</h1>
          <p className="lede">The link may be old or mistyped. Head back to the academy homepage.</p>
          <div className="btn-row">
            <Button to="/" icon={<HomeIcon size={18} />}>Back to the homepage</Button>
            <Button href={SOCIAL.telegram} variant="secondary" icon={<Send size={18} />}>Join on Telegram</Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
