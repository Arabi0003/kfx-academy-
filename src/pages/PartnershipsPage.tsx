import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Partnerships from '../components/sections/Partnerships';

export default function PartnershipsPage() {
  usePageMeta({ title: 'Professional Partnerships | KFX Elite Trading Academy', description: 'The professional relationships of the KFX founder with HFM Markets, Exness Ltd. and FundedNext.', path: '/partnerships' });
  return (
    <>
      <PageHeader eyebrow="Partnerships" title="Professional Partnerships" lede="Professional relationships behind the academy." />
      <Partnerships />
    </>
  );
}
