import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Education from '../components/sections/Education';
import FinalCta from '../components/sections/FinalCta';

export default function EducationPage() {
  usePageMeta({ title: 'Trading Education | KFX Elite Trading Academy', description: 'The KFX beginner trading programme: four weeks, three live classes a week, from forex fundamentals to risk management.', path: '/education' });
  return (
    <>
      <PageHeader eyebrow="Education" title="Trading Education" lede="A structured beginner programme, taught step by step." />
      <Education />
      <FinalCta />
    </>
  );
}
