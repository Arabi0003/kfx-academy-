import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import JourneyTimeline from '../components/sections/JourneyTimeline';
import StatementBand from '../components/sections/StatementBand';

export default function FounderJourneyPage() {
  usePageMeta({ title: 'Professional Journey | KFX Elite Trading Academy', description: 'The stages of four years in the financial markets, from the KFX founder.', path: '/founder/journey' });
  return (
    <>
      <PageHeader eyebrow="Founder" title="Professional Journey" lede="Four years in the markets, one stage at a time." />
      <JourneyTimeline />
      <StatementBand />
    </>
  );
}
