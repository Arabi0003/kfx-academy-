import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import ContactSection from '../components/sections/ContactSection';

export default function ContactPage() {
  usePageMeta({ title: 'Contact | KFX Elite Trading Academy', description: 'Contact KFX Elite Trading Academy through WhatsApp, Telegram or the enquiry form.', path: '/contact' });
  return (
    <>
      <PageHeader eyebrow="Contact" title="Contact" lede="Questions about education, mentorship or partnerships? Start here." />
      <ContactSection />
    </>
  );
}
