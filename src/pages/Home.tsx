import { usePageMeta } from '../hooks/usePageMeta';
import Welcome from '../components/home/Welcome';
import Programmes from '../components/home/Programmes';
import FounderIntro from '../components/sections/FounderIntro';
import FinalCta from '../components/sections/FinalCta';
import IntroVideo from '../components/video/IntroVideo';

import SiteBanner from '../components/home/SiteBanner';
import HeroGate from '../site/HeroGate';
import DynamicSections from '../site/DynamicSections';
export default function Home() {
  usePageMeta({
    title: 'KFX Elite Trading Academy | Trade. Learn. Grow. Succeed.',
    description: 'KFX Elite Trading Academy offers forex trading education, market insights, mentorship, free daily signals through Telegram and a disciplined community.',
    path: '/',
  });
  return (
    <>
      <HeroGate />
      <SiteBanner />
      <DynamicSections placement="home_after_hero" />
      <Welcome />
      <Programmes />
      <FounderIntro more />
      <DynamicSections placement="home_before_cta" />
      <FinalCta />
      <IntroVideo />
    </>
  );
}
