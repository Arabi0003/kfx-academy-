import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Card, ConfirmDialog, EmptyState, ErrorState, Modal, Notice, PageHeader, Skeleton, StatCard } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { currentAal, currentSessionId, listFactors } from '../../../lib/authApi';
import { countRows, errorMessage, rpc, select } from '../../../lib/db';
import { fmtDateTime } from '../../../lib/format';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';

export default function SecurityCenter() {
  useDocTitle('Security');
  const { access, can } = usePortal();
  const mine = currentSessionId();
  const q = useAsync(async () => {
    const [factors, left, sessions, failed, suspicious] = await Promise.all([
      listFactors(),
      rpc<number>('kfx_recovery_codes_left').catch(() => 0),
      select('user_sessions', { select: '*,member:profiles!user_sessions_user_id_fkey(full_name,email)', order: { column: 'last_seen_at', ascending: false }, limit: 80 }),
      can('security') ? countRows('security_events', [['kind', 'in', ['login_failed', 'mfa_failed']], ['created_at', 'gte', new Date(Date.now() - 86400000).toISOString()]]) : Promise.resolve(0),
      can('security') ? countRows('security_events', [['kind', 'eq', 'suspicious'], ['created_at', 'gte', new Date(Date.now() - 7 * 86400000).toISOString()]]) : Promise.resolve(0),
    ]);
    return { factors, left: Number(left) || 0, sessions: sessions.rows, failed, suspicious };
  }, [can]);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'codes' } | { kind: 'revoke'; row: Row } | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  async function doConfirm() {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === 'codes') setCodes(await rpc<string[]>('kfx_generate_recovery_codes'));
      else {
        await rpc('kfx_revoke_session', { p_id: str(confirm.row, 'id') });
        setFlash({ kind: 'success', text: 'The session was revoked. That device loses access within moments.' });
      }
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  const d = q.data;
  const totp = d?.factors.find((f) => f.factor_type === 'totp' && f.status === 'verified');
  const allowed = (r: Row) => str(r, 'user_id') === access?.userId || can('owner_security');

  return (
    <>
      <PageHeader title="Security" subtitle="Two-step verification, devices and sign-in monitoring." actions={can('security') ? <Link className="pt-btn" to="/control/security/events">Security events</Link> : undefined} />
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
      {q.loading && !d ? <Skeleton rows={6} /> : d ? (
        <>
          <div className="pt-statgrid">
            <StatCard label="This session" value={currentAal() === 'aal2' ? 'Two-step' : 'Password only'} tone={currentAal() === 'aal2' ? 'green' : 'red'} hint="Verified by the server" />
            <StatCard label="Authenticator app" value={totp ? 'Registered' : 'Missing'} tone={totp ? 'green' : 'red'} />
            <StatCard label="Recovery codes left" value={d.left} tone={d.left <= 2 ? 'gold' : 'blue'} hint={d.left <= 2 ? 'Generate a new set soon' : undefined} />
            {can('security') ? <StatCard label="Failed sign-ins (24 h)" value={d.failed} tone={d.failed > 0 ? 'red' : undefined} hint={`${d.suspicious} suspicious pattern(s) in 7 days`} /> : null}
          </div>
          <Card title="Recovery codes" actions={<button type="button" className="pt-btn" onClick={() => setConfirm({ kind: 'codes' })}>Generate new codes</button>}>
            <p className="pt-hint">Each code works once if you lose your authenticator. Generating a new set cancels the old unused codes. Only the codes’ fingerprints are stored.</p>
          </Card>
          <Card title="Devices and sessions" className="pt-card--flush">
            {d.sessions.length === 0 ? <EmptyState title="No sessions recorded yet" /> : (
              <div className="pt-tablewrap">
                <table className="pt-table">
                  <thead><tr><th scope="col">Who</th><th scope="col">Device</th><th scope="col">Address</th><th scope="col">Last active</th><th scope="col">State</th><th scope="col">Actions</th></tr></thead>
                  <tbody>
                    {d.sessions.map((s) => (
                      <tr key={str(s, 'id')}>
                        <td data-label="Who">{str(s, 'member.full_name')}</td>
                        <td data-label="Device">{str(s, 'user_agent').slice(0, 48)}</td>
                        <td data-label="Address">{str(s, 'ip') || '-'}</td>
                        <td data-label="Last active">{fmtDateTime(s.last_seen_at)}</td>
                        <td data-label="State"><Badge value={s.revoked_at ? 'revoked' : str(s, 'session_id') === mine ? 'this device' : 'active'} /></td>
                        <td data-label="Actions" className="pt-table__actions">
                          {!s.revoked_at && str(s, 'session_id') !== mine && allowed(s) ? <button type="button" className="pt-btn pt-btn--sm pt-btn--danger-ghost" onClick={() => setConfirm({ kind: 'revoke', row: s })}>Revoke</button> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : null}
      {confirm ? (
        <ConfirmDialog
          title={confirm.kind === 'codes' ? 'Generate new recovery codes?' : 'Revoke this session?'}
          message={confirm.kind === 'codes' ? 'Your old unused codes stop working. You will see the new codes once.' : 'The device is signed out of the control centre on its next request.'}
          confirmLabel="Confirm"
          danger={confirm.kind === 'revoke'}
          busy={busy}
          onConfirm={() => void doConfirm()}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
      {codes ? (
        <Modal title="Your new recovery codes" onClose={() => setCodes(null)}>
          <p className="pt-hint">Shown only now. Store them offline.</p>
          <ul className="cc-codes cc-codes--light">{codes.map((c) => (<li key={c}>{c}</li>))}</ul>
          <div className="pt-form__actions"><button type="button" className="pt-btn" onClick={() => void navigator.clipboard.writeText(codes.join('\n'))}>Copy</button><button type="button" className="pt-btn pt-btn--primary" onClick={() => setCodes(null)}>I have saved them</button></div>
        </Modal>
      ) : null}
    </>
  );
}
