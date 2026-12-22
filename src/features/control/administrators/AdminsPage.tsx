import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { Badge, Card, EmptyState, ErrorState, Modal, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { callFunction, errorMessage, insert, remove, select, selectOne, update } from '../../../lib/db';
import { fmtDateTime } from '../../../lib/format';
import { str } from '../../../lib/rows';
import { CONTROL_ROLES, ROLE_LABEL } from '../../../types/portal';
import type { Role } from '../../../types/portal';
import ResourceManager from '../../shared/ResourceManager';
import type { ResourceConfig } from '../../shared/resourceTypes';

const CREATABLE: Role[] = ['system_admin', 'content_admin', 'student_manager', 'support_manager', 'tech_officer'];

function CreateAdmin({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ full_name: '', email: '', password: '', role: 'content_admin' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (f.full_name.trim().length < 2) return setError('Enter the administrator’s full name.');
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Enter a valid email address.');
    if (f.password.length < 10 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) return setError('The temporary password needs at least 10 characters with a letter and a number.');
    try {
      setBusy(true);
      await callFunction('control-admin', { action: 'create', full_name: f.full_name.trim(), email: f.email.trim().toLowerCase(), password: f.password, role: f.role });
      setOpen(false);
      setF({ full_name: '', email: '', password: '', role: 'content_admin' });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="pt-btn pt-btn--primary" onClick={() => setOpen(true)}>
        <UserPlus size={16} aria-hidden="true" /> Create administrator
      </button>
      {open ? (
        <Modal title="Create an administrator" onClose={() => setOpen(false)}>
          <form className="pt-form" onSubmit={(e) => void submit(e)} noValidate>
            <p className="pt-hint">The account is created confirmed. Give the temporary password privately. On first sign-in they must register an authenticator app.</p>
            <div className="pt-field"><label htmlFor="ca-n">Full name</label><input id="ca-n" className="pt-input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} autoComplete="off" /></div>
            <div className="pt-field"><label htmlFor="ca-e">Email address</label><input id="ca-e" className="pt-input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="off" /></div>
            <div className="pt-field"><label htmlFor="ca-p">Temporary password</label><input id="ca-p" className="pt-input" type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="off" /></div>
            <div className="pt-field">
              <label htmlFor="ca-r">Role</label>
              <select id="ca-r" className="pt-input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
                {CREATABLE.map((r) => (<option key={r} value={r}>{ROLE_LABEL[r]}</option>))}
              </select>
            </div>
            {error ? <Notice kind="error">{error}</Notice> : null}
            <div className="pt-form__actions">
              <button type="button" className="pt-btn" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
              <button type="submit" className="pt-btn pt-btn--primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

const act = (label: string, fn: (row: Record<string, unknown>) => Promise<unknown>, message: string, opts: { confirm?: string; tone?: 'danger'; show?: (row: Record<string, unknown>) => boolean } = {}) => ({
  label,
  confirm: opts.confirm,
  tone: opts.tone,
  show: opts.show,
  run: async (row: Record<string, unknown>) => {
    await fn(row);
    return message;
  },
});

export const adminsConfig: ResourceConfig = {
  title: 'Administrators',
  subtitle: 'Accounts that can enter the control centre. Only the owner can create, suspend or change them.',
  noun: 'administrator role',
  createLabel: 'Grant a role',
  table: 'user_roles',
  select: '*,member:profiles(full_name,email,status)',
  baseFilters: [['role', 'in', CONTROL_ROLES]],
  columns: [
    { key: 'member.full_name', label: 'Name' },
    { key: 'member.email', label: 'Email' },
    { key: 'role', label: 'Role', format: 'badge' },
    { key: 'member.status', label: 'Account', format: 'badge' },
    { key: 'created_at', label: 'Added', format: 'date' },
  ],
  fields: [
    { name: 'user_id', label: 'Existing user', type: 'relation', required: true, editLocked: true, relation: { table: 'profiles', select: 'id,full_name,email', value: 'id', label: (r) => `${str(r, 'full_name')} (${str(r, 'email')})`, order: 'full_name' } },
    { name: 'role', label: 'Role', type: 'select', required: true, options: CONTROL_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] })) },
  ],
  searchColumns: [],
  filters: [{ name: 'role', label: 'Role', options: CONTROL_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] })) }],
  allowDelete: true,
  csvName: 'administrators',
  renderToolbar: (reload) => <CreateAdmin onDone={reload} />,
  rowActions: [
    { label: 'Open', href: (r) => `/control/administrators/${str(r, 'user_id')}` },
    act('Suspend', (r) => update('profiles', [['id', 'eq', str(r, 'user_id')]], { status: 'suspended' }), 'The administrator was suspended.', { confirm: 'Suspend this administrator? They lose all access immediately.', tone: 'danger', show: (r) => str(r, 'member.status') === 'active' }),
    act('Activate', (r) => update('profiles', [['id', 'eq', str(r, 'user_id')]], { status: 'active' }), 'The administrator is active.', { show: (r) => str(r, 'member.status') !== 'active' }),
    act('Reset 2-step', (r) => callFunction('control-admin', { action: 'reset_mfa', user_id: str(r, 'user_id') }), 'Two-step verification was reset. They must register a new authenticator at next sign-in.', { confirm: 'Remove this account’s authenticator and recovery codes? They will have to register again.', tone: 'danger' }),
    act('Email reset link', (r) => callFunction('control-admin', { action: 'send_recovery', user_id: str(r, 'user_id') }), 'A password reset link was emailed by Supabase.', { confirm: 'Email a password reset link to this administrator?' }),
  ],
};

export function AdminsPage() {
  return <ResourceManager key="admins" config={adminsConfig} />;
}

export function AdminDetail() {
  const { userId = '' } = useParams();
  useDocTitle('Administrator');
  const { can } = usePortal();
  const q = useAsync(async () => {
    const [profile, roles, sessions, actions] = await Promise.all([
      selectOne('profiles', { filters: [['id', 'eq', userId]] }),
      select('user_roles', { filters: [['user_id', 'eq', userId]] }),
      select('user_sessions', { filters: [['user_id', 'eq', userId]], order: { column: 'created_at', ascending: false }, limit: 15 }).catch(() => ({ rows: [] as Record<string, unknown>[], count: null })),
      can('audit') ? select('audit_logs', { filters: [['actor_id', 'eq', userId]], order: { column: 'created_at', ascending: false }, limit: 15 }) : Promise.resolve({ rows: [] as Record<string, unknown>[], count: null }),
    ]);
    return { profile, roles: roles.rows, sessions: sessions.rows, actions: actions.rows };
  }, [userId]);
  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const d = q.data;
  if (!d || !d.profile) return <EmptyState title="Account not found" action={<Link className="pt-btn" to="/control/administrators">Back</Link>} />;
  return (
    <>
      <PageHeader title={str(d.profile, 'full_name')} subtitle={str(d.profile, 'email')} actions={<Link className="pt-btn" to="/control/administrators">All administrators</Link>} />
      <div className="pt-twocol">
        <Card title="Account">
          <dl className="pt-dl">
            <dt>Status</dt><dd><Badge value={str(d.profile, 'status')} /></dd>
            <dt>Roles</dt><dd>{d.roles.map((r) => ROLE_LABEL[str(r, 'role') as Role] ?? str(r, 'role')).join(', ')}</dd>
            <dt>Member since</dt><dd>{fmtDateTime(d.profile.created_at)}</dd>
          </dl>
        </Card>
        <Card title="Login history">
          {d.sessions.length === 0 ? <EmptyState title="No sign-ins recorded" /> : (
            <ul className="pt-list">
              {d.sessions.map((s) => (
                <li key={str(s, 'id')}>
                  <span><b>{fmtDateTime(s.created_at)}</b><small>{str(s, 'ip') || 'address not recorded'} · {str(s, 'user_agent').slice(0, 60)}</small></span>
                  <Badge value={s.revoked_at ? 'revoked' : str(s, 'aal') === 'aal2' ? 'two-step' : 'password'} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title="Recent activity">
        {d.actions.length === 0 ? <EmptyState title="No recorded actions" /> : (
          <ul className="pt-list">
            {d.actions.map((a) => (
              <li key={str(a, 'id')}>
                <span><b>{str(a, 'summary') || str(a, 'action')}</b><small>{str(a, 'table_name')}</small></span>
                <span>{fmtDateTime(a.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

const AREAS: Array<{ area: string; note: string }> = [
  { area: 'students', note: 'Students and approvals' }, { area: 'courses', note: 'Courses and lessons' }, { area: 'mentorship', note: 'Mentorship' },
  { area: 'signals', note: 'Trading signals' }, { area: 'analysis', note: 'Market analysis' }, { area: 'community', note: 'Announcements' },
  { area: 'support', note: 'Student support' }, { area: 'reports', note: 'Reports' }, { area: 'audit', note: 'Audit logs' },
  { area: 'content', note: 'Pages and sections' }, { area: 'design', note: 'Themes' }, { area: 'hero', note: 'Hero slideshow' }, { area: 'media', note: 'Media library' },
  { area: 'messages', note: 'Contact messages' }, { area: 'notifications', note: 'Notification centre' }, { area: 'site_settings', note: 'Site settings, maintenance' },
  { area: 'security', note: 'Security monitoring' }, { area: 'deployments_view', note: 'See deployments' }, { area: 'deployments_request', note: 'Request a deployment' },
];
const MANAGED: Role[] = ['system_admin', 'content_admin', 'student_manager', 'support_manager', 'tech_officer'];

export function PermissionsMatrix() {
  useDocTitle('Permissions');
  const q = useAsync(async () => (await select('role_permissions', { limit: 500 })).rows, []);
  const [busy, setBusy] = useState('');
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const has = new Set((q.data ?? []).map((r) => `${str(r, 'role')}|${str(r, 'area')}`));

  async function toggle(role: Role, area: string) {
    const key = `${role}|${area}`;
    try {
      setBusy(key);
      if (has.has(key)) await remove('role_permissions', [['role', 'eq', role], ['area', 'eq', area]]);
      else await insert('role_permissions', { role, area });
      setFlash({ kind: 'success', text: 'Permission updated. It applies to the next request that role makes.' });
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy('');
    }
  }

  return (
    <>
      <PageHeader title="Permissions" subtitle="Which areas each role can use. The owner always has every area and cannot be limited." />
      <Notice kind="info">Reset-two-step, administrator creation, role changes and deployment approval stay with the owner and cannot be delegated here.</Notice>
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      <Card className="pt-card--flush">
        <div className="pt-tablewrap">
          <table className="pt-table">
            <thead>
              <tr><th scope="col">Area</th>{MANAGED.map((r) => (<th key={r} scope="col">{ROLE_LABEL[r]}</th>))}</tr>
            </thead>
            <tbody>
              {AREAS.map((a) => (
                <tr key={a.area}>
                  <td data-label="Area"><b>{a.note}</b></td>
                  {MANAGED.map((r) => (
                    <td key={r} data-label={ROLE_LABEL[r]}>
                      <label className="pt-check">
                        <input type="checkbox" checked={has.has(`${r}|${a.area}`)} disabled={busy === `${r}|${a.area}`} onChange={() => void toggle(r, a.area)} aria-label={`${ROLE_LABEL[r]}: ${a.note}`} />
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
