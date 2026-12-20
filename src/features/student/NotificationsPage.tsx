import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { errorMessage, remove, select, update } from '../../lib/db';
import { fmtDateTime } from '../../lib/format';
import { str } from '../../lib/rows';
import type { Row } from '../../lib/rows';

export default function NotificationsPage() {
  useDocTitle('Notifications');
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  const navigate = useNavigate();
  const q = useAsync(() => select('notifications', { filters: [['user_id', 'eq', uid]], order: { column: 'created_at', ascending: false }, limit: 100 }), [uid]);
  const [error, setError] = useState<string | null>(null);
  const rows = q.data?.rows ?? [];
  const unread = rows.filter((r) => !r.read_at).length;

  async function open(n: Row) {
    try {
      if (!n.read_at) await update('notifications', [['id', 'eq', str(n, 'id')]], { read_at: new Date().toISOString() });
    } catch (e) {
      setError(errorMessage(e));
      return;
    }
    const link = str(n, 'link');
    if (link.startsWith('/')) navigate(link);
    else q.reload();
  }

  async function markAll() {
    try {
      await update('notifications', [['user_id', 'eq', uid], ['read_at', 'is', null]], { read_at: new Date().toISOString() });
      q.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function dismiss(n: Row) {
    try {
      await remove('notifications', [['id', 'eq', str(n, 'id')]]);
      q.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Course updates, new lessons, mentorship schedules, announcements, signals and account messages."
        actions={
          unread > 0 ? (
            <button type="button" className="pt-btn" onClick={() => void markAll()}>
              Mark all as read
            </button>
          ) : undefined
        }
      />
      {error ? <Notice kind="error">{error}</Notice> : null}
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !q.data ? (
        <Skeleton rows={6} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState title="No notifications yet" />
        </Card>
      ) : (
        <Card className="pt-card--flush">
          <ul className="pt-notifs">
            {rows.map((n) => (
              <li key={str(n, 'id')} className={n.read_at ? '' : 'is-unread'}>
                <button type="button" className="pt-notifs__main" onClick={() => void open(n)}>
                  <span className="pt-notifs__top">
                    <Badge value={str(n, 'kind')} />
                    <small>{fmtDateTime(n.created_at)}</small>
                  </span>
                  <b>{str(n, 'title')}</b>
                  {str(n, 'body') ? <span>{str(n, 'body')}</span> : null}
                </button>
                <button type="button" className="pt-btn pt-btn--sm pt-btn--danger-ghost" onClick={() => void dismiss(n)} aria-label="Delete notification">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
