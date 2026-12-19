import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Methodology from '../components/sections/Methodology';

export default function MethodologyPage() {
  usePageMeta({ title: 'Trading Methodologies | KFX Elite Trading Academy', description: 'Market structure, support and resistance, trendlines, price action and Smart Money Concepts explained with simple diagrams.', path: '/methodology' });
  return (
    <>
      <PageHeader eyebrow="Methodology" title="Trading Methodologies" lede="The concepts we teach, explained visually." />
      <Methodology />
    </>
  );
}
