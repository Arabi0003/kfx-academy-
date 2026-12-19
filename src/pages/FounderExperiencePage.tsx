import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import ExperienceAreas from '../components/founder/ExperienceAreas';
import Methodology from '../components/sections/Methodology';

export default function FounderExperiencePage() {
  usePageMeta({ title: 'Trading Experience | KFX Elite Trading Academy', description: 'The areas of the market studied and taught by the KFX founder.', path: '/founder/experience' });
  return (
    <>
      <PageHeader eyebrow="Founder" title="Trading Experience" lede="The subjects behind the lessons." />
      <ExperienceAreas />
      <Methodology />
    </>
  );
}
