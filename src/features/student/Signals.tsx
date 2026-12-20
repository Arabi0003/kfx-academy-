import { useState } from 'react';
import { Badge, Card, Disclaimer, EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { select } from '../../lib/db';
import { fmtDateTime } from '../../lib/format';
import { bool, str } from '../../lib/rows';

type View = 'open' | 'history' | 'all';

export default function Signals() {
  useDocTitle('Trading signals');
  const [view, setView] = useState<View>('open');
  const q = useAsync(() => select('trading_signals', { filters: [['is_published', 'eq', true]], order: { column: 'published_at', ascending: false }, limit: 100 }), []);
  const rows = (q.data?.rows ?? []).filter((s) => (view === 'all' ? true : view === 'open' ? str(s, 'status') === 'open' && !bool(s, 'archived') : str(s, 'status') !== 'open' || bool(s, 'archived')));

  return (
    <>
      <PageHeader title="Trading signals" subtitle="Educational trade ideas published by the academy." />
      <Disclaimer />
      <div className="pt-tabs" role="tablist">
        {(['open', 'history', 'all'] as View[]).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} className={view === v ? 'is-active' : ''} onClick={() => setView(v)}>
            {v === 'open' ? 'Open' : v === 'history' ? 'History' : 'All'}
          </button>
        ))}
      </div>
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !q.data ? (
        <Skeleton rows={6} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState title="No signals to show" text={view === 'open' ? 'There are no open signals right now.' : undefined} />
        </Card>
      ) : (
        <div className="pt-signalgrid">
          {rows.map((s) => (
            <article key={str(s, 'id')} className={`pt-signal pt-signal--${str(s, 'direction')}`}>
              <header>
                <h3>{str(s, 'instrument')}</h3>
                <Badge value={str(s, 'direction')} />
                <Badge value={str(s, 'status')} />
              </header>
              <dl className="pt-dl pt-dl--tight">
                <dt>Entry</dt>
                <dd>{str(s, 'entry_price')}</dd>
                <dt>Stop loss</dt>
                <dd>{str(s, 'stop_loss') || '-'}</dd>
                <dt>Take profit 1</dt>
                <dd>{str(s, 'take_profit_1') || '-'}</dd>
                {str(s, 'take_profit_2') ? (
                  <>
                    <dt>Take profit 2</dt>
                    <dd>{str(s, 'take_profit_2')}</dd>
                  </>
                ) : null}
                {str(s, 'take_profit_3') ? (
                  <>
                    <dt>Take profit 3</dt>
                    <dd>{str(s, 'take_profit_3')}</dd>
                  </>
                ) : null}
              </dl>
              {str(s, 'analysis_note') ? <p className="pt-signal__note">{str(s, 'analysis_note')}</p> : null}
              <footer>
                <small>Published {fmtDateTime(s.published_at)}</small>
                {bool(s, 'archived') ? <Badge value="archived" /> : null}
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
