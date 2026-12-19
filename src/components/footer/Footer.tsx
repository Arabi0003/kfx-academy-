import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa6';
import { Send } from 'lucide-react';
import Reveal from '../common/Reveal';
import SocialLinks from '../common/SocialLinks';
import Button from '../buttons/Button';
import { DEVELOPER_NAME, DEVELOPER_URL } from '../../data/developer';
import { LOGO } from '../../data/assets';
import { LEGAL_LINKS } from '../../data/navigation';
import { RISK_WARNING, SITE, SOCIAL } from '../../data/site';
import { WHATSAPP_DISPLAY, WHATSAPP_ENABLED, whatsappLink } from '../../lib/whatsapp';

const ACADEMY = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Education', to: '/education' },
  { label: 'Market Insights', to: '/market-insights' },
  { label: 'Mentorship', to: '/mentorship' },
  { label: 'Community', to: '/community' },
  { label: 'Partnerships', to: '/partnerships' },
];

const FOUNDER = [
  { label: 'Meet the Founder', to: '/founder' },
  { label: 'Professional Journey', to: '/founder/journey' },
  { label: 'Trading Experience', to: '/founder/experience' },
  { label: 'Brand and Vision', to: '/founder/vision' },
];

export default function Footer() {
  return (
    <footer className="footer">
      <Reveal y={20}>
        <div className="container footer__grid">
          <div className="footer__brand">
            <img src={LOGO.src} width={150} height={Math.round(150 / LOGO.aspect)} alt={LOGO.alt} loading="lazy" decoding="async" />
            <p className="footer__name brand-font">{SITE.name}</p>
            <p className="footer__text">
              A trading education academy and community built on discipline, knowledge and vision. Founded by {SITE.founder}, known as {SITE.founderAlias}.
            </p>
            <p className="footer__h footer__h--follow">Follow us</p>
            <SocialLinks labels={false} className="footer__social" />
          </div>

          <nav aria-label="Academy navigation">
            <h2 className="footer__h">Academy</h2>
            <ul>
              {ACADEMY.map((l) => (
                <li key={l.to}>
                  <Link to={l.to}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Founder">
            <h2 className="footer__h">Founder</h2>
            <ul>
              {FOUNDER.map((l) => (
                <li key={l.to}>
                  <Link to={l.to}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal">
            <h2 className="footer__h">Legal</h2>
            <ul>
              {LEGAL_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer__connect">
            <h2 className="footer__h">Contact</h2>
            <div className="footer__actions">
              {WHATSAPP_ENABLED ? (
                <Button href={whatsappLink()} size="md" icon={<FaWhatsapp size={18} />} className="footer__wa">
                  WhatsApp support
                </Button>
              ) : null}
              <Button href={SOCIAL.telegram} size="md" variant="secondary" icon={<Send size={16} />}>
                Telegram community
              </Button>
            </div>
            {WHATSAPP_ENABLED ? <p className="footer__number">{WHATSAPP_DISPLAY}</p> : null}
            <Link to="/contact" className="footer__contact-link">Send an enquiry</Link>
          </div>
        </div>
      </Reveal>

      <div className="container footer__legal">
        <p className="footer__risk">{RISK_WARNING}</p>
        <div className="footer__bottom">
          <p className="footer__copy">© {new Date().getFullYear()} {SITE.shortName}. All rights reserved.</p>
          <p className="footer__copy footer__tag">{SITE.tagline}</p>
        </div>
        {DEVELOPER_NAME ? (
          <p className="footer__dev">
            Website developed by{' '}
            {DEVELOPER_URL ? (
              <a href={DEVELOPER_URL} target="_blank" rel="noopener noreferrer">
                {DEVELOPER_NAME}
              </a>
            ) : (
              <strong>{DEVELOPER_NAME}</strong>
            )}
          </p>
        ) : null}
      </div>
      <div className="container footer__devrow">
        <p className="footer__copy footer__dev">
            Developed by{' '}
            <a href="https://yalerima.com.ng" target="_blank" rel="noopener noreferrer">YALERIMA.COM.NG</a>
          </p>
      </div>
    </footer>
  );
}
