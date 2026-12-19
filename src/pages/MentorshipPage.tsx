import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Mentorship from '../components/sections/Mentorship';
import FinalCta from '../components/sections/FinalCta';

export default function MentorshipPage() {
  usePageMeta({ title: 'Mentorship | KFX Elite Trading Academy', description: 'Mentorship at KFX Elite Trading Academy focuses on education, patience, discipline and risk management.', path: '/mentorship' });
  return (
    <>
      <PageHeader eyebrow="Mentorship" title="Mentorship" lede="Guided development built on patience, discipline and risk management." />
      <Mentorship />
      <FinalCta />
    </>
  );
}
