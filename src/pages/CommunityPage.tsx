import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Community from '../components/sections/Community';
import Gallery from '../components/sections/Gallery';

export default function CommunityPage() {
  usePageMeta({ title: 'Trading Community | KFX Elite Trading Academy', description: 'Join the KFX Elite Trading Academy community on Telegram to learn, share knowledge and build discipline.', path: '/community' });
  return (
    <>
      <PageHeader eyebrow="Community" title="Trading Community" lede="A place to learn, share knowledge and grow together." />
      <Community />
      <Gallery more />
    </>
  );
}
