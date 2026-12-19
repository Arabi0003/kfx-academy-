import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import VisionSection from '../components/founder/VisionSection';
import StatementBand from '../components/sections/StatementBand';
import Partnerships from '../components/sections/Partnerships';

export default function FounderVisionPage() {
  usePageMeta({ title: 'Personal Brand and Vision | KFX Elite Trading Academy', description: 'The leadership, community vision and long-term ambition of the KFX founder.', path: '/founder/vision' });
  return (
    <>
      <PageHeader eyebrow="Founder" title="Personal Brand and Vision" lede="Leadership, community and a long-term ambition." />
      <StatementBand />
      <VisionSection />
      <Partnerships />
    </>
  );
}
