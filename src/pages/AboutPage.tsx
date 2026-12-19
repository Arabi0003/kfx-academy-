import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import AboutStory from '../components/sections/AboutStory';
import Intro from '../components/sections/Intro';
import Philosophy from '../components/sections/Philosophy';
import FinalCta from '../components/sections/FinalCta';

export default function AboutPage() {
  usePageMeta({ title: 'About the Academy | KFX Elite Trading Academy', description: 'Learn about KFX Elite Trading Academy, its philosophy and its commitment to disciplined trading education.', path: '/about' });
  return (
    <>
      <PageHeader eyebrow="About" title="About the Academy" lede="Who we are, what we believe and how we teach." />
      <AboutStory />
      <Intro />
      <Philosophy />
      <FinalCta />
    </>
  );
}
