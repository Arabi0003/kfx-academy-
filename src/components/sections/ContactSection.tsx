import { Send } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa6';
import Button from '../buttons/Button';
import Reveal from '../common/Reveal';
import SocialLinks from '../common/SocialLinks';
import ContactForm from '../forms/ContactForm';
import { SOCIAL } from '../../data/site';
import { WHATSAPP_ENABLED, whatsappLink } from '../../lib/whatsapp';

export default function ContactSection() {
  return (
    <section id="contact" className="section">
      <div className="container contact">
        <Reveal>
          <div className="contact__info">
            <p className="eyebrow">Reach the academy</p>
            <h2 className="h2">The fastest way to reach us.</h2>
            <p className="lede">Message the academy directly, or send us an enquiry about education, mentorship, the community or a partnership.</p>
            <div className="btn-row">
              <Button href={SOCIAL.telegram} size="lg" icon={<Send size={18} />}>
                Message on Telegram
              </Button>
              {WHATSAPP_ENABLED ? (
                <Button href={whatsappLink()} size="lg" variant="secondary" icon={<FaWhatsapp size={18} />}>
                  WhatsApp
                </Button>
              ) : null}
            </div>
            <p className="contact__follow">Follow the academy</p>
            <SocialLinks />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="contact__form glass">
            <ContactForm />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
