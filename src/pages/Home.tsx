import { usePageMeta } from '../hooks/usePageMeta';
import Hero from '../components/hero/Hero';
import Welcome from '../components/home/Welcome';
import Programmes from '../components/home/Programmes';
import FounderIntro from '../components/sections/FounderIntro';
import FinalCta from '../components/sections/FinalCta';
import IntroVideo from '../components/video/IntroVideo';

import SiteBanner from '../components/home/SiteBanner';
export default function Home() {
  usePageMeta({
    title: 'KFX Elite Trading Academy | Trade. Learn. Grow. Succeed.',
    description: 'KFX Elite Trading Academy offers forex trading education, market insights, mentorship, free daily signals through Telegram and a disciplined community.',
    path: '/',
  });
  return (
    <>
      <Hero />
      <SiteBanner />
      <Welcome />
      <Programmes />
      <FounderIntro more />
      <FinalCta />
      <IntroVideo />
    </>
  );
}
