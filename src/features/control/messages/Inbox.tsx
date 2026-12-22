import { useState } from 'react';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { cleanSearch, errorMessage, insert, select, update } from '../../../lib/db';
import { fmtDateTime, titleCase } from '../../../lib/format';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';

const STATUSES = ['new', 'read', 'pending', 'replied', 'archived'] as const;

export default function Inbox() {
  useDocTitle('Messages');
  const { access } = usePortal();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [selId, setSelId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const search = cleanSearch(q);

  const list = useAsync(() => select('contact_messages', { order: { column: 'created_at', ascending: false }, limit: 150, filters: status ? [['status', 'eq', status]] : [], or: search ? `name.ilike.*${search}*,email.ilike.*${search}*,message.ilike.*${search}*,topic.ilike.*${search}*` : undefined }), [status, search]);
  const counts = useAsync(async () => {
    const c: Record<string, number> = { all: 0 };
    for (const r of (await select('contact_messages', { select: 'status', limit: 2000 })).rows) {
      c.all = (c.all ?? 0) + 1;
      c[str(r, 'status')] = (c[str(r, 'status')] ?? 0) + 1;
    }
    return c;
  }, []);
  const rows = list.data?.rows ?? [];
  const sel: Row | undefined = rows.find((r) => str(r, 'id') === selId);
  const notes = useAsync(async () => (selId ? (await select('message_notes', { select: '*,author:profiles(full_name)', filters: [['message_id', 'eq', selId]], order: { column: 'created_at', ascending: true }, limit: 100 })).rows : ([] as Row[])), [selId]);

  async function setMsgStatus(id: string, next: string) {
    try {
      setBusy(true);
      await update('contact_messages', [['id', 'eq', id]], { status: next });
      list.reload();
      counts.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  function open(r: Row) {
    setSelId(str(r, 'id'));
    setFlash(null);
    if (str(r, 'status') === 'new') void setMsgStatus(str(r, 'id'), 'read');
  }

  async function addNote() {
    if (!selId || !access || !note.trim()) return;
    try {
      setBusy(true);
      await insert('message_notes', { message_id: selId, author_id: access.userId, body: note.trim() });
      setNote('');
      notes.reload();
    } catch (e) {
      setFlash({ kind: 'error', text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  const mailto = sel && str(sel, 'email') ? `mailto:${encodeURIComponent(str(sel, 'email')).replace('%40', '@')}?subject=${encodeURIComponent(`Re: ${str(sel, 'topic')}`)}` : '';

  return (
    <>
      <PageHeader title="Messages" subtitle="Enquiries sent through the website contact form." />
      <div className="pt-tabs" role="tablist">
        {['', ...STATUSES].map((s) => (
          <button key={s || 'all'} type="button" role="tab" aria-selected={status === s} className={status === s ? 'is-active' : ''} onClick={() => { setStatus(s); setSelId(null); }}>
            {s ? titleCase(s) : 'All'} {counts.data ? `(${counts.data[s || 'all'] ?? 0})` : ''}
          </button>
        ))}
      </div>
      <label className="pt-search cc-inbox__search"><span className="pt-sr">Search</span><input type="search" placeholder="Search sender, subject or message…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : null}
      <div className={`cc-inbox ${sel ? 'is-detail' : ''}`}>
        <Card className="pt-card--flush cc-inbox__list">
          {list.loading && !list.data ? <Skeleton rows={6} /> : rows.length === 0 ? <EmptyState title="No messages" text="Messages from the contact form appear here. Nothing is shown unless a visitor actually sent it." /> : (
            <ul>
              {rows.map((r) => (
                <li key={str(r, 'id')}>
                  <button type="button" className={`${str(r, 'status') === 'new' ? 'is-new' : ''} ${str(r, 'id') === selId ? 'is-sel' : ''}`} onClick={() => open(r)}>
                    <b>{str(r, 'name')}</b>
                    <span>{str(r, 'topic')} · {str(r, 'message').slice(0, 70)}</span>
                    <small>{fmtDateTime(r.created_at)} <Badge value={str(r, 'status')} /></small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="cc-inbox__detail">
          {!sel ? <EmptyState title="Select a message" /> : (
            <>
              <button type="button" className="pt-btn pt-btn--sm cc-inbox__back" onClick={() => setSelId(null)}>Back to the list</button>
              <h2>{str(sel, 'topic')}</h2>
              <p className="pt-hint">From <b>{str(sel, 'name')}</b>{str(sel, 'email') ? ` (${str(sel, 'email')})` : ' (no email given)'} · {fmtDateTime(sel.created_at)}</p>
              <p className="cc-inbox__body">{str(sel, 'message')}</p>
              <div className="pt-form__actions cc-left">
                {STATUSES.filter((s) => s !== str(sel, 'status')).map((s) => (<button key={s} type="button" className="pt-btn pt-btn--sm" disabled={busy} onClick={() => void setMsgStatus(str(sel, 'id'), s)}>Mark {s}</button>))}
                {mailto ? <a className="pt-btn pt-btn--sm pt-btn--primary" href={mailto}>Reply by email app</a> : null}
              </div>
              <p className="pt-hint">Replying directly from this dashboard needs a verified email delivery service, which is not configured. “Reply by email app” opens your own email app. Then mark the message as replied.</p>
              <p className="pt-subhead">Internal notes</p>
              <ul className="pt-list">
                {(notes.data ?? []).map((n) => (<li key={str(n, 'id')}><span><b>{str(n, 'author.full_name') || 'Staff'}</b><small>{str(n, 'body')}</small></span><span>{fmtDateTime(n.created_at)}</span></li>))}
              </ul>
              <div className="pt-assign">
                <input className="pt-input" aria-label="Internal note" placeholder="Add a private note (visitors never see this)" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
                <button type="button" className="pt-btn" disabled={busy || !note.trim()} onClick={() => void addNote()}>Add note</button>
              </div>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
