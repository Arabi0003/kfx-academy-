import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { errorMessage, insert, select, selectOne, update } from '../../lib/db';
import { fmtDateTime, titleCase } from '../../lib/format';
import { bool, str } from '../../lib/rows';

export default function TicketThread({ staff, backTo }: { staff: boolean; backTo: string }) {
  const { id = '' } = useParams();
  useDocTitle('Support request');
  const q = useAsync(async () => {
    const ticket = await selectOne('support_tickets', { select: '*,student:profiles!support_tickets_user_id_fkey(full_name,email)', filters: [['id', 'eq', id]] });
    const messages = await select('support_messages', { select: '*,sender:profiles(full_name)', filters: [['ticket_id', 'eq', id]], order: { column: 'created_at', ascending: true }, limit: 200 });
    return { ticket, messages: messages.rows };
  }, [id]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const text = body.trim();
    if (!text) return setError('Write a message first.');
    try {
      setBusy(true);
      await insert('support_messages', { ticket_id: id, body: text });
      setBody('');
      q.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(status: string) {
    try {
      setBusy(true);
      await update('support_tickets', [['id', 'eq', id]], { status });
      q.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (q.loading && !q.data) return <Skeleton rows={6} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const ticket = q.data?.ticket;
  if (!ticket) return <EmptyState title="Support request not found" action={<Link className="pt-btn" to={backTo}>Back</Link>} />;
  const closed = str(ticket, 'status') === 'closed';

  return (
    <>
      <PageHeader
        title={str(ticket, 'subject')}
        subtitle={staff ? `${str(ticket, 'student.full_name')} (${str(ticket, 'student.email')}) · ${titleCase(str(ticket, 'category'))}` : titleCase(str(ticket, 'category'))}
        actions={
          <>
            <Badge value={str(ticket, 'status')} />
            <Link className="pt-btn" to={backTo}>
              Back
            </Link>
            {staff ? (
              <select className="pt-input" aria-label="Change status" value={str(ticket, 'status')} disabled={busy} onChange={(e) => void setStatus(e.target.value)}>
                {['open', 'in_progress', 'resolved', 'closed'].map((s) => (
                  <option key={s} value={s}>
                    {titleCase(s)}
                  </option>
                ))}
              </select>
            ) : null}
          </>
        }
      />
      <Card>
        <ol className="pt-thread">
          {(q.data?.messages ?? []).map((m) => (
            <li key={str(m, 'id')} className={bool(m, 'is_staff') ? 'is-staff' : 'is-student'}>
              <p className="pt-thread__meta">
                <b>{bool(m, 'is_staff') ? `${str(m, 'sender.full_name') || 'KFX support'} (academy)` : str(m, 'sender.full_name') || 'Student'}</b>
                <span>{fmtDateTime(m.created_at)}</span>
              </p>
              <p className="pt-thread__body">{str(m, 'body')}</p>
            </li>
          ))}
        </ol>
        {closed ? (
          <Notice kind="info">This request is closed. Send a message to reopen it.</Notice>
        ) : null}
        <form className="pt-form" onSubmit={(e) => void send(e)} noValidate>
          <div className="pt-field">
            <label htmlFor="tt-body">Your reply</label>
            <textarea id="tt-body" className="pt-input" rows={4} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          {error ? <Notice kind="error">{error}</Notice> : null}
          <div className="pt-form__actions">
            <button type="submit" className="pt-btn pt-btn--primary" disabled={busy}>
              {busy ? 'Sending…' : 'Send reply'}
            </button>
          </div>
        </form>
      </Card>
    </>
  );
}
