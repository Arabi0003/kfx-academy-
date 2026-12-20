import { Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { select } from '../../lib/db';
import { fmtDate } from '../../lib/format';
import { bool, str } from '../../lib/rows';
import { Paragraphs } from './StudentCommon';

export default function CommunityPage() {
  useDocTitle('Community');
  const q = useAsync(async () => {
    const [announcements, settings] = await Promise.all([
      select('announcements', { filters: [['is_published', 'eq', true]], order: { column: 'created_at', ascending: false }, limit: 40 }),
      select('academy_settings', { filters: [['key', 'in', ['community_telegram', 'community_notice']]], limit: 5 }),
    ]);
    const map = new Map(settings.rows.map((r) => [str(r, 'key'), typeof r.value === 'string' ? r.value : ''] as const));
    const rows = [...announcements.rows].sort((a, b) => Number(bool(b, 'pinned')) - Number(bool(a, 'pinned')));
    return { rows, link: map.get('community_telegram') ?? '', notice: map.get('community_notice') ?? '' };
  }, []);

  return (
    <>
      <PageHeader title="Community" subtitle="Academy announcements and community resources." />
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !q.data ? (
        <Skeleton rows={6} />
      ) : q.data ? (
        <>
          {q.data.link || q.data.notice ? (
            <Card title="Community resources">
              {q.data.notice ? <Paragraphs text={q.data.notice} /> : null}
              {q.data.link ? (
                <a className="pt-btn pt-btn--primary" href={q.data.link} target="_blank" rel="noopener noreferrer">
                  Open the student community
                </a>
              ) : null}
            </Card>
          ) : (
            <Notice kind="info">Community links will appear here when the academy adds them. If you expected access, contact support.</Notice>
          )}
          <Card title="Announcements">
            {q.data.rows.length === 0 ? (
              <EmptyState title="No announcements yet" />
            ) : (
              <ul className="pt-feed">
                {q.data.rows.map((a) => (
                  <li key={str(a, 'id')} className={bool(a, 'pinned') ? 'is-pinned' : ''}>
                    <p className="pt-feed__meta">
                      {bool(a, 'pinned') ? <b>Pinned · </b> : null}
                      {fmtDate(a.created_at)}
                    </p>
                    <h3>{str(a, 'title')}</h3>
                    <Paragraphs text={str(a, 'body')} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}
    </>
  );
}
