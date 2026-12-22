import { useState } from 'react';
import type { FormEvent } from 'react';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { callFunction, errorMessage, insert, rpc, select } from '../../../lib/db';
import { fmtDateTime } from '../../../lib/format';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';

export default function Deployments() {
  useDocTitle('Deployments');
  const { access, can } = usePortal();
  const q = useAsync(async () => (await select('deployment_history', { order: { column: 'created_at', ascending: false }, limit: 50 })).rows, []);
  const [version, setVersion] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const rows = q.data ?? [];
  const live = rows.find((r) => str(r, 'status') === 'success');

  async function request(e: FormEvent) {
    e.preventDefault();
    if (!access || version.trim().length < 2) return setFlash({ kind: 'error', text: 'Describe what should be deployed (at least 2 characters).' });
    try {
      setBusy(true);
      await insert('deployment_history', { version: version.trim().slice(0, 80), note: note.trim().slice(0, 300) || null, status: 'requested', requested_by: access.userId });
      setVersion('');
      setNote('');
      setFlash({ kind: 'success', text: 'Deployment requested. The owner must approve it before anything runs.' });
      q.reload();
    } catch (err) {
      setFlash({ kind: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function act(r: Row, what: 'approve' | 'reject' | 'start') {
    try {
      setBusy(true);
      if (what === 'start') {
        await callFunction('control-deploy', { id: str(r, 'id') });
        setFlash({ kind: 'success', text: 'The deployment workflow was started on GitHub. Its result appears here when it finishes.' });
      } else {
        await rpc('kfx_review_deployment', { p_id: str(r, 'id'), p_decision: what === 'approve' ? 'approved' : 'rejected' });
        setFlash({ kind: 'success', text: what === 'approve' ? 'Approved. You can now start it.' : 'Rejected.' });
      }
      q.reload();
    } catch (err) {
      setFlash({ kind: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Deployments" subtitle="Source-code changes go live only through an approved build. Content, themes and settings publish without a deployment." />
      <Notice kind="info">Deployments run through GitHub Actions and Firebase Hosting. Until the GitHub token and workflow secrets are set (docs/CONTROL_CENTER_SETUP.md), “Start deployment” reports that it is not configured. No shell commands can be run from this page, and no token is ever sent to your browser.</Notice>
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      <div className="pt-twocol">
        <Card title="Current website version">
          {live ? <dl className="pt-dl"><dt>Version</dt><dd>{str(live, 'version') || '-'}</dd><dt>Deployed</dt><dd>{fmtDateTime(live.finished_at ?? live.created_at)}</dd><dt>Commit</dt><dd>{str(live, 'commit_sha').slice(0, 10) || '-'}</dd></dl> : <EmptyState title="No successful deployment recorded yet" text="Deployments you ran by hand before this system existed are not listed." />}
        </Card>
        {can('deployments_request') ? (
          <Card title="Request a deployment">
            <form className="pt-form" onSubmit={(e) => void request(e)} noValidate>
              <div className="pt-field"><label htmlFor="dp-v">What is being deployed?</label><input id="dp-v" className="pt-input" value={version} maxLength={80} placeholder="For example: new courses page" onChange={(e) => setVersion(e.target.value)} /></div>
              <div className="pt-field"><label htmlFor="dp-n">Notes (optional)</label><textarea id="dp-n" className="pt-input" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></div>
              <div className="pt-form__actions"><button type="submit" className="pt-btn pt-btn--primary" disabled={busy}>Request approval</button></div>
            </form>
          </Card>
        ) : null}
      </div>
      <Card title="Publishing history" className="pt-card--flush">
        {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
        {q.loading && !q.data ? <Skeleton rows={5} /> : rows.length === 0 ? <EmptyState title="No deployments recorded" /> : (
          <div className="pt-tablewrap">
            <table className="pt-table">
              <thead><tr><th scope="col">Requested</th><th scope="col">Version</th><th scope="col">Status</th><th scope="col">Result</th><th scope="col">Actions</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={str(r, 'id')}>
                    <td data-label="Requested">{fmtDateTime(r.created_at)}</td>
                    <td data-label="Version">{str(r, 'version')}<small className="cc-sub">{str(r, 'note')}</small></td>
                    <td data-label="Status"><Badge value={str(r, 'status')} /></td>
                    <td data-label="Result">{str(r, 'error') || (str(r, 'run_url').startsWith('https://') ? <a href={str(r, 'run_url')} target="_blank" rel="noopener noreferrer">Build log</a> : '-')}</td>
                    <td data-label="Actions" className="pt-table__actions">
                      {can('deployments_approve') && str(r, 'status') === 'requested' ? (<><button type="button" className="pt-btn pt-btn--sm pt-btn--primary" disabled={busy} onClick={() => void act(r, 'approve')}>Approve</button><button type="button" className="pt-btn pt-btn--sm pt-btn--danger-ghost" disabled={busy} onClick={() => void act(r, 'reject')}>Reject</button></>) : null}
                      {can('deployments_approve') && str(r, 'status') === 'approved' ? <button type="button" className="pt-btn pt-btn--sm pt-btn--primary" disabled={busy} onClick={() => void act(r, 'start')}>Start deployment</button> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
