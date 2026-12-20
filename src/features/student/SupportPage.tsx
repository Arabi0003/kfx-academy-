import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Card, EmptyState, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { errorMessage, insert, select } from '../../lib/db';
import { fmtDateTime, titleCase } from '../../lib/format';
import { str } from '../../lib/rows';

const CATEGORIES = ['general', 'courses', 'mentorship', 'signals', 'account', 'technical'];

export default function SupportPage() {
  useDocTitle('Help and support');
  const { access } = usePortal();
  const uid = access?.userId ?? '';
  const q = useAsync(() => select('support_tickets', { filters: [['user_id', 'eq', uid]], order: { column: 'updated_at', ascending: false }, limit: 100 }), [uid]);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('general');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFlash(null);
    if (subject.trim().length < 3) return setFlash({ kind: 'error', text: 'Enter a subject of at least 3 characters.' });
    if (message.trim().length < 10) return setFlash({ kind: 'error', text: 'Please describe your question in at least 10 characters.' });
    try {
      setBusy(true);
      const rows = await insert('support_tickets', { user_id: uid, subject: subject.trim(), category, status: 'open' });
      const ticket = rows[0];
      if (ticket) await insert('support_messages', { ticket_id: str(ticket, 'id'), body: message.trim() });
      setSubject('');
      setMessage('');
      setFlash({ kind: 'success', text: 'Your request was sent. We will reply here.' });
      q.reload();
    } catch (err) {
      setFlash({ kind: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Help and support" subtitle="Ask the academy a question and follow the replies here." />
      <div className="pt-twocol">
        <Card title="New request">
          <form className="pt-form" onSubmit={(e) => void submit(e)} noValidate>
            <div className="pt-field">
              <label htmlFor="sp-subject">Subject</label>
              <input id="sp-subject" className="pt-input" maxLength={160} value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <div className="pt-field">
              <label htmlFor="sp-cat">Topic</label>
              <select id="sp-cat" className="pt-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {titleCase(c)}
                  </option>
                ))}
              </select>
            </div>
            <div className="pt-field">
              <label htmlFor="sp-msg">Your message</label>
              <textarea id="sp-msg" className="pt-input" rows={5} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
            <div className="pt-form__actions">
              <button type="submit" className="pt-btn pt-btn--primary" disabled={busy}>
                {busy ? 'Sending…' : 'Send request'}
              </button>
            </div>
          </form>
        </Card>
        <Card title="My requests">
          {q.error ? <ErrorState message={q.error} onRetry={q.reload} /> : null}
          {q.loading && !q.data ? (
            <Skeleton rows={4} />
          ) : (q.data?.rows ?? []).length === 0 ? (
            <EmptyState title="You have not sent a request yet" />
          ) : (
            <ul className="pt-list pt-list--spaced">
              {(q.data?.rows ?? []).map((t) => (
                <li key={str(t, 'id')}>
                  <div className="pt-grow">
                    <Link to={`/student/support/${str(t, 'id')}`}>
                      <b>{str(t, 'subject')}</b>
                    </Link>
                    <small>Updated {fmtDateTime(t.updated_at)}</small>
                  </div>
                  <Badge value={str(t, 'status')} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
