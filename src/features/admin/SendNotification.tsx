import { useState } from 'react';
import type { FormEvent } from 'react';
import { Send } from 'lucide-react';
import { Modal, Notice } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { errorMessage, rpc, select } from '../../lib/db';
import { str } from '../../lib/rows';

export default function SendNotification({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="pt-btn" onClick={() => setOpen(true)}>
        <Send size={16} aria-hidden="true" /> Send notification
      </button>
      {open ? (
        <SendForm
          onClose={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            onDone();
          }}
        />
      ) : null}
    </>
  );
}

function SendForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [audience, setAudience] = useState<'all' | 'user'>('all');
  const [userId, setUserId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const students = useAsync(
    () => select('profiles', { select: 'id,full_name,email,user_roles!inner(role)', filters: [['user_roles.role', 'eq', 'student'], ['status', 'eq', 'active']], order: { column: 'full_name' }, limit: 500 }),
    [],
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3) return setError('Enter a title of at least 3 characters.');
    if (audience === 'user' && !userId) return setError('Choose a student.');
    if (link.trim() && !link.trim().startsWith('/')) return setError('The link must be a page inside the academy, for example /student/signals.');
    try {
      setBusy(true);
      await rpc<number>('kfx_send_notification', { p_audience: audience, p_user: audience === 'user' ? userId : null, p_title: title.trim(), p_body: body.trim() || null, p_link: link.trim() || null });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Send a notification" onClose={onClose}>
      <form className="pt-form" onSubmit={(e) => void submit(e)} noValidate>
        <div className="pt-field">
          <label htmlFor="sn-aud">Send to</label>
          <select id="sn-aud" className="pt-input" value={audience} onChange={(e) => setAudience(e.target.value === 'user' ? 'user' : 'all')}>
            <option value="all">All active students</option>
            <option value="user">One student</option>
          </select>
        </div>
        {audience === 'user' ? (
          <div className="pt-field">
            <label htmlFor="sn-user">Student</label>
            <select id="sn-user" className="pt-input" value={userId} onChange={(e) => setUserId(e.target.value)}>
              <option value="">Choose…</option>
              {(students.data?.rows ?? []).map((r) => (
                <option key={str(r, 'id')} value={str(r, 'id')}>
                  {str(r, 'full_name')} ({str(r, 'email')})
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="pt-field">
          <label htmlFor="sn-title">Title</label>
          <input id="sn-title" className="pt-input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="pt-field">
          <label htmlFor="sn-body">Message</label>
          <textarea id="sn-body" className="pt-input" rows={4} value={body} maxLength={500} onChange={(e) => setBody(e.target.value)} />
        </div>
        <div className="pt-field">
          <label htmlFor="sn-link">Link inside the academy (optional)</label>
          <input id="sn-link" className="pt-input" placeholder="/student/signals" value={link} onChange={(e) => setLink(e.target.value)} />
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <div className="pt-form__actions">
          <button type="button" className="pt-btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="pt-btn pt-btn--primary" disabled={busy}>
            {busy ? 'Sending…' : 'Send'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
