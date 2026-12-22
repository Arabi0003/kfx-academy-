import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { errorMessage, rpc, select, upsert } from '../../../lib/db';
import { fmtDateTime, titleCase } from '../../../lib/format';
import { str } from '../../../lib/rows';

const CATEGORIES = ['registration', 'message', 'admin', 'security', 'publish', 'content', 'system', 'account'];

export default function NotificationCentre() {
  useDocTitle('Notifications');
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  const [cat, setCat] = useState('');
  const [tab, setTab] = useState<'list' | 'prefs'>('list');
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const q = useAsync(async () => {
    const [n, reads, prefs] = await Promise.all([
      select('admin_notifications', { order: { column: 'created_at', ascending: false }, limit: 200 }),
      select('admin_notification_reads', { filters: [['user_id', 'eq', uid]], limit: 1000 }),
      select('notification_prefs', { filters: [['user_id', 'eq', uid]], limit: 20 }),
    ]);
    return { rows: n.rows, read: new Set(reads.rows.map((r) => str(r, 'notification_id'))), prefs: new Map(prefs.rows.map((r) => [str(r, 'category'), { inApp: r.in_app !== false, email: r.email === true }] as const)) };
  }, [uid]);

  const d = q.data;
  const visible = (d?.rows ?? []).filter((n) => (d?.prefs.get(str(n, 'category'))?.inApp ?? true) && (!cat || str(n, 'category') === cat));
  const unread = visible.filter((n) => !d?.read.has(str(n, 'id'))).length;

  async function mark(ids: string[] | null) {
    try {
      await rpc('kfx_mark_notifications_read', ids ? { p_ids: ids } : {});
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    }
  }

  async function setPref(category: string, inApp: boolean) {
    try {
      await upsert('notification_prefs', { user_id: uid, category, in_app: inApp, email: false }, 'user_id,category');
      setFlash({ kind: 'success', text: 'Preference saved.' });
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    }
  }

  return (
    <>
      <PageHeader title="Notification centre" subtitle="Registrations, messages, security events, publishing and system alerts." actions={unread > 0 ? <button type="button" className="pt-btn" onClick={() => void mark(null)}>Mark all as read</button> : undefined} />
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      <div className="pt-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'list'} className={tab === 'list' ? 'is-active' : ''} onClick={() => setTab('list')}>History {unread ? `(${unread} unread)` : ''}</button>
        <button type="button" role="tab" aria-selected={tab === 'prefs'} className={tab === 'prefs' ? 'is-active' : ''} onClick={() => setTab('prefs')}>Preferences</button>
      </div>
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !d ? <Skeleton rows={6} /> : d && tab === 'list' ? (
        <>
          <div className="pt-chips" role="group" aria-label="Category">
            <button type="button" className={cat === '' ? 'is-active' : ''} onClick={() => setCat('')}>All</button>
            {CATEGORIES.map((c) => (<button key={c} type="button" className={cat === c ? 'is-active' : ''} onClick={() => setCat(c)}>{titleCase(c)}</button>))}
          </div>
          {visible.length === 0 ? <Card><EmptyState title="No notifications" text="Events appear here as they happen. Nothing is invented." /></Card> : (
            <Card className="pt-card--flush">
              <ul className="pt-notifs">
                {visible.map((n) => {
                  const isRead = d.read.has(str(n, 'id'));
                  return (
                    <li key={str(n, 'id')} className={isRead ? '' : 'is-unread'}>
                      <div className="pt-notifs__main">
                        <span className="pt-notifs__top"><Badge value={str(n, 'category')} /><Badge value={str(n, 'severity') === 'info' ? 'normal' : str(n, 'severity') === 'warning' ? 'high' : 'rejected'} /><small>{fmtDateTime(n.created_at)}</small></span>
                        <b>{str(n, 'title')}</b>
                        {str(n, 'body') ? <span>{str(n, 'body')}</span> : null}
                        {str(n, 'link').startsWith('/') ? <Link to={str(n, 'link')}>Open</Link> : null}
                      </div>
                      {!isRead ? <button type="button" className="pt-btn pt-btn--sm" onClick={() => void mark([str(n, 'id')])}>Mark read</button> : null}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </>
      ) : d ? (
        <Card title="What should appear in your notification centre?">
          <ul className="pt-list">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <label className="pt-check"><input type="checkbox" checked={d.prefs.get(c)?.inApp ?? true} onChange={(e) => void setPref(c, e.target.checked)} /><span>{titleCase(c)}</span></label>
                <span className="pt-hint">Email: not available</span>
              </li>
            ))}
          </ul>
          <p className="pt-hint">Email notifications are prepared but switched off. They need a verified email provider to be configured, and nothing is ever reported as emailed without one.</p>
        </Card>
      ) : null}
    </>
  );
}
