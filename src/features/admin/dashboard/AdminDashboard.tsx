import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatCard } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { rpc, select } from '../../../lib/db';
import { fmtDate, fmtDateTime, isoDate } from '../../../lib/format';
import { get, num, str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';

export default function AdminDashboard() {
  useDocTitle('Dashboard');
  const { access, can } = usePortal();
  const [from, setFrom] = useState(() => isoDate(new Date(Date.now() - 30 * 86400000)));
  const [to, setTo] = useState(() => isoDate(new Date()));

  const stats = useAsync(() => rpc<Row>('kfx_admin_stats', { p_from: from, p_to: to }), [from, to]);
  const recent = useAsync(async () => {
    if (!can('students')) return [] as Row[];
    return (await select('profiles', { select: 'id,full_name,email,status,created_at,user_roles!inner(role)', filters: [['user_roles.role', 'eq', 'student']], order: { column: 'created_at', ascending: false }, limit: 6 })).rows;
  }, [can]);
  const activity = useAsync(async () => {
    if (!can('audit')) return [] as Row[];
    return (await select('audit_logs', { select: '*,actor:profiles(full_name)', order: { column: 'created_at', ascending: false }, limit: 8 })).rows;
  }, [can]);

  const s = stats.data;
  const series = Array.isArray(get(s, 'registrations')) ? (get(s, 'registrations') as Row[]) : [];
  const chart = series.map((r) => ({ label: str(r, 'day').slice(5), value: num(r, 'count') }));

  return (
    <>
      <PageHeader
        title={`Welcome${access?.fullName ? `, ${access.fullName.split(' ')[0]}` : ''}`}
        subtitle="A live summary of the academy."
        actions={
          <div className="pt-daterange">
            <label>
              <span className="pt-sr">From</span>
              <input className="pt-input" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <span aria-hidden="true">to</span>
            <label>
              <span className="pt-sr">To</span>
              <input className="pt-input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
        }
      />
      {stats.error ? <ErrorState message={stats.error} onRetry={stats.reload} /> : null}
      {stats.loading && !s ? (
        <Skeleton rows={5} />
      ) : s ? (
        <div className="pt-statgrid">
          <StatCard label="Registered students" value={num(s, 'total_students')} tone="blue" />
          <StatCard label="Active students" value={num(s, 'active_students')} tone="green" />
          <StatCard label="Pending applications" value={num(s, 'pending_applications')} tone="gold" hint={num(s, 'pending_applications') > 0 ? 'Waiting for review' : undefined} />
          <StatCard label="Courses" value={num(s, 'total_courses')} />
          <StatCard label="Published courses" value={num(s, 'published_courses')} tone="green" />
          <StatCard label="Active mentorships" value={num(s, 'active_mentorships')} tone="blue" />
          <StatCard label="Upcoming classes" value={num(s, 'upcoming_classes')} />
          <StatCard label="Unread student messages" value={num(s, 'unread_messages')} tone="gold" hint="Support requests awaiting a reply" />
          <StatCard label="New registrations" value={num(s, 'new_in_range')} hint={`${from} to ${to}`} />
        </div>
      ) : null}

      <div className="pt-twocol">
        <Card title="Registrations in this period">
          <BarChart data={chart.slice(-30)} />
        </Card>
        <Card title="Recent registrations" actions={can('students') ? <Link to="/admin/students">View all</Link> : undefined}>
          {recent.loading && !recent.data ? (
            <Skeleton rows={4} />
          ) : (recent.data ?? []).length === 0 ? (
            <EmptyState title="No registrations yet" />
          ) : (
            <ul className="pt-list">
              {(recent.data ?? []).map((r) => (
                <li key={str(r, 'id')}>
                  <Link to={`/admin/students/${str(r, 'id')}`}>
                    <b>{str(r, 'full_name')}</b>
                    <small>{str(r, 'email')}</small>
                  </Link>
                  <span>{fmtDate(r.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {can('audit') ? (
        <Card title="Recent administrative activity" actions={<Link to="/admin/audit">Open audit logs</Link>}>
          {activity.loading && !activity.data ? (
            <Skeleton rows={4} />
          ) : (activity.data ?? []).length === 0 ? (
            <EmptyState title="No activity recorded yet" />
          ) : (
            <ul className="pt-list">
              {(activity.data ?? []).map((r) => (
                <li key={str(r, 'id')}>
                  <span>
                    <b>{str(r, 'actor.full_name') || 'System'}</b>
                    <small>
                      {str(r, 'action').toLowerCase()} in {str(r, 'table_name').replace(/_/g, ' ')}
                    </small>
                  </span>
                  <span>{fmtDateTime(r.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </>
  );
}
