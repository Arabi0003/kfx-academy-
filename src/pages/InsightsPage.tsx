import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Insights from '../components/sections/Insights';
import FinalCta from '../components/sections/FinalCta';

export default function InsightsPage() {
  usePageMeta({ title: 'Market Insights | KFX Elite Trading Academy', description: 'Short educational notes from KFX Elite Trading Academy on liquidity, market structure, risk management and trading psychology.', path: '/market-insights' });
  return (
    <>
      <PageHeader eyebrow="Insights" title="Market Insights" lede="Educational notes on structure, liquidity, risk and mindset." />
      <Insights />
      <FinalCta />
    </>
  );
}
