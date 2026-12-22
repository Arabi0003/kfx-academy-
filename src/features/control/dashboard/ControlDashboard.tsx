import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatCard } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { rpc, select } from '../../../lib/db';
import { fmtDate, fmtDateTime, isoDate, titleCase } from '../../../lib/format';
import { get, num, str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';
import type { Area } from '../../../types/portal';

const SHORTCUTS: Array<{ to: string; label: string; text: string; area: Area }> = [
  { to: '/control/pages', label: 'Edit website pages', text: 'Draft, preview, publish, roll back', area: 'content' },
  { to: '/control/hero', label: 'Hero slideshow', text: 'Images, order, headline', area: 'hero' },
  { to: '/control/design', label: 'Design and themes', text: 'Colours, fonts, layout', area: 'design' },
  { to: '/control/messages', label: 'Read messages', text: 'Website enquiries', area: 'messages' },
  { to: '/control/applications', label: 'Review applications', text: 'Approve new students', area: 'students' },
  { to: '/control/deployments', label: 'Deployments', text: 'History and approvals', area: 'deployments_view' },
];

export default function ControlDashboard() {
  useDocTitle('Overview');
  const { access, can } = usePortal();
  const [from, setFrom] = useState(() => isoDate(new Date(Date.now() - 30 * 86400000)));
  const [to, setTo] = useState(() => isoDate(new Date()));
  const stats = useAsync(() => rpc<Row>('kfx_control_stats', { p_from: from, p_to: to }), [from, to]);
  const activity = useAsync(async () => (can('audit') ? (await select('audit_logs', { select: '*,actor:profiles(full_name)', order: { column: 'created_at', ascending: false }, limit: 8 })).rows : ([] as Row[])), [can]);
  const alerts = useAsync(async () => (can('notifications') ? (await select('admin_notifications', { order: { column: 'created_at', ascending: false }, limit: 6 })).rows : ([] as Row[])), [can]);

  const s = stats.data;
  const regs = (Array.isArray(get(s, 'registrations')) ? (get(s, 'registrations') as Row[]) : []).map((r) => ({ label: str(r, 'day').slice(5), value: num(r, 'count') }));
  const auth = (Array.isArray(get(s, 'auth_activity')) ? (get(s, 'auth_activity') as Row[]) : []);
  const last = get(s, 'last_deployment');
  const lastRow = typeof last === 'object' && last !== null ? (last as Row) : null;

  return (
    <>
      <PageHeader
        title={`Welcome${access?.fullName ? `, ${access.fullName.split(' ')[0]}` : ''}`}
        subtitle="Live figures from your database. Nothing on this page is estimated."
        actions={
          <div className="pt-daterange">
            <label><span className="pt-sr">From</span><input className="pt-input" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
            <span aria-hidden="true">to</span>
            <label><span className="pt-sr">To</span><input className="pt-input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        }
      />
      {stats.error ? <ErrorState message={stats.error} onRetry={stats.reload} /> : null}
      {stats.loading && !s ? (
        <Skeleton rows={6} />
      ) : s ? (
        <>
          <div className="pt-statgrid">
            <StatCard label="Registered students" value={num(s, 'students_total')} tone="blue" />
            <StatCard label="Active students" value={num(s, 'students_active')} tone="green" />
            <StatCard label="Inactive students" value={num(s, 'students_inactive')} hint={`${num(s, 'students_pending')} awaiting approval`} />
            <StatCard label="New registrations" value={num(s, 'new_registrations')} hint={`${from} to ${to}`} tone="gold" />
            <StatCard label="Administrators" value={num(s, 'admins_total')} hint={`${num(s, 'admins_active')} active`} />
            <StatCard label="Contact messages" value={num(s, 'messages_total')} />
            <StatCard label="Unread messages" value={num(s, 'messages_unread')} tone="gold" />
            <StatCard label="Pending enquiries" value={num(s, 'messages_pending')} />
            <StatCard label="Website mode" value={get(s, 'maintenance') === true ? 'Maintenance' : 'Live'} tone={get(s, 'maintenance') === true ? 'red' : 'green'} hint="From the maintenance setting" />
            <StatCard label="Last deployment" value={lastRow ? titleCase(str(lastRow, 'status')) : 'None yet'} hint={lastRow ? fmtDateTime(lastRow.created_at) : 'No deployment recorded'} />
            <StatCard label="Content publishes (30 days)" value={num(s, 'content_updates_30d')} />
            <StatCard label="Failed sign-ins (24 h)" value={num(s, 'failed_logins_24h')} tone={num(s, 'failed_logins_24h') > 0 ? 'red' : undefined} hint={`${num(s, 'successful_logins_24h')} successful`} />
          </div>

          <div className="pt-twocol">
            <Card title="Registrations in this period"><BarChart data={regs.slice(-30)} /></Card>
            <Card title="Sign-in activity (14 days)">
              <BarChart data={auth.map((r) => ({ label: str(r, 'day').slice(5), value: num(r, 'ok') }))} />
              <p className="pt-hint">Bars show completed two-step sign-ins. Failed attempts: {auth.reduce((n, r) => n + num(r, 'failed'), 0)}.</p>
            </Card>
          </div>
        </>
      ) : null}

      <Card title="Shortcuts">
        <div className="cc-shortcuts">
          {SHORTCUTS.filter((x) => can(x.area)).map((x) => (
            <Link key={x.to} to={x.to} className="cc-shortcut">
              <b>{x.label}</b>
              <span>{x.text}</span>
            </Link>
          ))}
        </div>
      </Card>

      <div className="pt-twocol">
        <Card title="System notifications" actions={can('notifications') ? <Link to="/control/notifications">Open centre</Link> : undefined}>
          {alerts.loading && !alerts.data ? <Skeleton rows={4} /> : (alerts.data ?? []).length === 0 ? <EmptyState title="No notifications yet" /> : (
            <ul className="pt-list">
              {(alerts.data ?? []).map((n) => (
                <li key={str(n, 'id')}>
                  <span><b>{str(n, 'title')}</b><small>{str(n, 'body')}</small></span>
                  <span>{fmtDate(n.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent administrative actions" actions={can('audit') ? <Link to="/control/audit">Audit logs</Link> : undefined}>
          {activity.loading && !activity.data ? <Skeleton rows={4} /> : (activity.data ?? []).length === 0 ? <EmptyState title="No activity recorded yet" /> : (
            <ul className="pt-list">
              {(activity.data ?? []).map((r) => (
                <li key={str(r, 'id')}>
                  <span><b>{str(r, 'actor.full_name') || 'System'}</b><small>{str(r, 'summary') || `${str(r, 'action').toLowerCase()} in ${str(r, 'table_name')}`}</small></span>
                  <span>{fmtDateTime(r.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
