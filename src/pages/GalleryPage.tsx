import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Gallery from '../components/sections/Gallery';

export default function GalleryPage() {
  usePageMeta({ title: 'Gallery | KFX Elite Trading Academy', description: 'Photographs of Khalifa and the KFX Elite Trading Academy community.', path: '/gallery' });
  return (
    <>
      <PageHeader eyebrow="Gallery" title="Gallery" lede="Photos of the founder and the KFX community." />
      <Gallery full />
    </>
  );
}
