import { usePageMeta } from '../hooks/usePageMeta';
import PageHeader from '../components/common/PageHeader';
import Signals from '../components/sections/Signals';

export default function SignalsPage() {
  usePageMeta({ title: 'Free Trading Signals | KFX Elite Trading Academy', description: 'Free daily trading signals are shared in the KFX Elite Trading Academy Telegram community for education only.', path: '/signals' });
  return (
    <>
      <PageHeader eyebrow="Signals" title="Free Trading Signals" lede="Shared every day through the KFX Telegram community." />
      <Signals />
    </>
  );
}
