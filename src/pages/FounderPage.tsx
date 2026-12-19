import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import FounderIntro from '../components/sections/FounderIntro';
import FounderLinks from '../components/founder/FounderLinks';
import FinalCta from '../components/sections/FinalCta';

export default function FounderPage() {
  usePageMeta({ title: 'Founder Profile | KFX Elite Trading Academy', description: 'Meet Abubakar Abdullahi Balami, known as Khalifa, founder of KFX Elite Trading Academy.', path: '/founder' });
  return (
    <>
      <PageHeader eyebrow="Founder" title="Founder Profile" lede="Abubakar Abdullahi Balami, known as Khalifa." />
      <FounderIntro />
      <FounderLinks />
      <FinalCta />
    </>
  );
}
