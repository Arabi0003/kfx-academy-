import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Card, ConfirmDialog, EmptyState, ErrorState, Notice, PageHeader, Skeleton, Badge } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { errorMessage, rpc, select, selectOne, update } from '../../../lib/db';
import { fmtDateTime } from '../../../lib/format';
import { str } from '../../../lib/rows';
import { readBlocks } from '../../../site/blocks';
import type { Block } from '../../../site/blocks';
import BlockRenderer from '../../../site/BlockRenderer';
import BlockEditor, { validateBlocks } from './BlockEditor';

type Entity = 'page' | 'section';

export default function ContentEditor() {
  const { entity: raw = 'page', id = '' } = useParams();
  const entity: Entity = raw === 'section' ? 'section' : 'page';
  const table = entity === 'page' ? 'website_pages' : 'website_sections';
  const back = entity === 'page' ? '/control/pages' : '/control/sections';
  useDocTitle('Content editor');
  const { access } = usePortal();
  const q = useAsync(async () => {
    const row = await selectOne(table, { filters: [['id', 'eq', id]] });
    const revisions = await select('content_revisions', { filters: [['entity', 'eq', entity], ['entity_id', 'eq', id]], order: { column: 'version', ascending: false }, limit: 30 });
    return { row, revisions: revisions.rows };
  }, [table, entity, id]);
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'publish' | 'rollback'; version?: number } | null>(null);
  const [note, setNote] = useState('');

  if (q.loading && !q.data) return <Skeleton rows={8} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const row = q.data?.row;
  if (!row) return <EmptyState title="Not found" action={<Link className="pt-btn" to={back}>Back</Link>} />;
  const saved = readBlocks(row.draft);
  const current = blocks ?? saved;
  const dirty = blocks !== null && JSON.stringify(blocks) !== JSON.stringify(saved);

  async function save(): Promise<boolean> {
    const problem = validateBlocks(current);
    if (problem) {
      setFlash({ kind: 'error', text: problem });
      return false;
    }
    try {
      await update(table, [['id', 'eq', id]], { draft: { blocks: current }, updated_by: access?.userId ?? null });
      return true;
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
      return false;
    }
  }

  async function onSave() {
    setBusy(true);
    if (await save()) {
      setFlash({ kind: 'success', text: 'Draft saved. Visitors do not see it until you publish.' });
      setBlocks(null);
      q.reload();
    }
    setBusy(false);
  }

  async function onConfirm() {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === 'publish') {
        if (!(await save())) return;
        const v = await rpc<number>('kfx_publish_content', { p_entity: entity, p_id: id, p_note: note.trim() || null });
        setFlash({ kind: 'success', text: `Published as version ${v}. It is now live on the website.` });
      } else {
        const v = await rpc<number>('kfx_rollback_content', { p_entity: entity, p_id: id, p_version: confirm.version ?? 0 });
        setFlash({ kind: 'success', text: `Rolled back. The restored content is live as version ${v}.` });
      }
      setBlocks(null);
      setNote('');
      q.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  const live = str(row, 'status') === 'published';
  return (
    <>
      <PageHeader
        title={str(row, 'title')}
        subtitle={entity === 'page' ? `Page address: /p/${str(row, 'slug')}` : `Home section: ${str(row, 'key')}`}
        actions={
          <>
            <Badge value={str(row, 'status')} />
            <Link className="pt-btn" to={back}>Back</Link>
            <button type="button" className="pt-btn" onClick={() => setPreview((v) => !v)}>{preview ? 'Edit' : 'Preview'}</button>
            <button type="button" className="pt-btn" disabled={busy || !dirty} onClick={() => void onSave()}>Save draft</button>
            <button type="button" className="pt-btn pt-btn--primary" disabled={busy} onClick={() => setConfirm({ kind: 'publish' })}>Publish</button>
          </>
        }
      />
      {dirty ? <Notice kind="info">You have unsaved changes.</Notice> : null}
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      <Card>
        {preview ? (
          <div className="cc-preview" aria-label="Preview">
            <BlockRenderer blocks={current} />
            {current.length === 0 ? <p className="pt-hint">Nothing to preview yet.</p> : null}
          </div>
        ) : (
          <BlockEditor blocks={current} onChange={setBlocks} />
        )}
      </Card>
      <Card title="Version history">
        <div className="pt-field"><label htmlFor="pub-note">Note for the next published version (optional)</label><input id="pub-note" className="pt-input" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} /></div>
        <p className="pt-hint">{live ? `Live version: ${str(row, 'version')}, published ${fmtDateTime(row.published_at)}.` : 'Not published yet.'} Rolling back publishes an earlier version immediately.</p>
        {(q.data?.revisions ?? []).length === 0 ? <EmptyState title="No published versions yet" /> : (
          <ul className="pt-list">
            {(q.data?.revisions ?? []).map((r) => (
              <li key={str(r, 'id')}>
                <span><b>Version {str(r, 'version')}</b><small>{fmtDateTime(r.created_at)}{str(r, 'note') ? ` · ${str(r, 'note')}` : ''}</small></span>
                <button type="button" className="pt-btn pt-btn--sm" disabled={busy || Number(r.version) === Number(row.version)} onClick={() => setConfirm({ kind: 'rollback', version: Number(r.version) })}>
                  {Number(r.version) === Number(row.version) ? 'Live' : 'Roll back to this'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {confirm ? (
        <ConfirmDialog
          title={confirm.kind === 'publish' ? 'Publish to the website?' : `Roll back to version ${confirm.version}?`}
          message={confirm.kind === 'publish' ? 'Your draft is saved and becomes visible to every visitor immediately. No code deployment is needed.' : 'The earlier version replaces the live content immediately. Your current draft is replaced too.'}
          confirmLabel={confirm.kind === 'publish' ? 'Publish now' : 'Roll back now'}
          busy={busy}
          onConfirm={() => void onConfirm()}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}
