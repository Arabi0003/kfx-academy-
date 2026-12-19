import { Home as HomeIcon, Send } from 'lucide-react';
import Button from '../components/buttons/Button';
import Reveal from '../components/common/Reveal';
import { LOGO } from '../data/assets';
import { SOCIAL } from '../data/site';
import { usePageTitle } from '../hooks/usePageTitle';

interface Props {
  title: string;
  notFound?: boolean;
}

export default function ComingSoon({ title, notFound = false }: Props) {
  usePageTitle(`${title} - KFX Elite Trading Academy`);
  return (
    <section className="soon">
      <div className="container soon__inner">
        <Reveal>
          <img className="soon__logo" src={LOGO.small} alt={LOGO.alt} width={120} height={Math.round(120 / LOGO.aspect)} />
          <p className="eyebrow">{notFound ? 'Not found' : 'Next phase'}</p>
          <h1 className="h2">{title}</h1>
          <p className="lede">
            {notFound
              ? 'This page does not exist. Head back to the academy homepage.'
              : 'This page is part of the next build phase and will be released once the homepage is approved. In the meantime, the full academy story lives on the homepage.'}
          </p>
          <div className="btn-row">
            <Button to="/" icon={<HomeIcon size={18} />}>Back to the homepage</Button>
            <Button href={SOCIAL.telegram} variant="secondary" icon={<Send size={18} />}>Join on Telegram</Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
