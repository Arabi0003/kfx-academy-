import { useState } from 'react';
import type { FormEvent } from 'react';
import { Badge, Card, ErrorState, Notice, PageHeader, Skeleton } from '../../components/portal/ui';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { changePassword } from '../../lib/authApi';
import { errorMessage, selectOne, update } from '../../lib/db';
import { fmtDate } from '../../lib/format';
import { bool, str } from '../../lib/rows';
import { ROLE_LABEL } from '../../types/portal';

export default function AccountSettings({ title }: { title: string }) {
  useDocTitle(title);
  const { access, refresh } = usePortal();
  const { user } = useAuth();
  const userId = access?.userId ?? '';
  const q = useAsync(() => selectOne('profiles', { filters: [['id', 'eq', userId]] }), [userId]);
  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [inapp, setInapp] = useState<boolean | null>(null);
  const [email, setEmail] = useState<boolean | null>(null);
  const [flash, setFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwFlash, setPwFlash] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  if (q.loading && !q.data) return <Skeleton rows={6} />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const p = q.data;
  const nameValue = name ?? str(p, 'full_name');
  const phoneValue = phone ?? str(p, 'phone');
  const inappValue = inapp ?? bool(p, 'notify_inapp');
  const emailValue = email ?? bool(p, 'notify_email');

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (nameValue.trim().length < 2) return setFlash({ kind: 'error', text: 'Enter your full name.' });
    if (phoneValue.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(phoneValue.trim())) return setFlash({ kind: 'error', text: 'Enter a valid phone number.' });
    try {
      setBusy(true);
      await update('profiles', [['id', 'eq', userId]], { full_name: nameValue.trim(), phone: phoneValue.trim() || null, notify_inapp: inappValue, notify_email: emailValue });
      setFlash({ kind: 'success', text: 'Your details were saved.' });
      refresh();
      q.reload();
    } catch (err) {
      setFlash({ kind: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return setPwFlash({ kind: 'error', text: 'Use at least 8 characters, with a letter and a number.' });
    if (next !== confirm) return setPwFlash({ kind: 'error', text: 'The new passwords do not match.' });
    setPwBusy(true);
    const result = await changePassword(user.email, current, next);
    setPwBusy(false);
    if (result.ok) {
      setCurrent('');
      setNext('');
      setConfirm('');
      setPwFlash({ kind: 'success', text: 'Your password was changed.' });
    } else setPwFlash({ kind: 'error', text: result.message });
  }

  return (
    <>
      <PageHeader title={title} subtitle="Your details, notifications and password." />
      <div className="pt-twocol">
        <Card title="Profile">
          <form className="pt-form" onSubmit={(e) => void saveProfile(e)} noValidate>
            <div className="pt-field">
              <label htmlFor="as-name">Full name</label>
              <input id="as-name" className="pt-input" value={nameValue} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="pt-field">
              <label htmlFor="as-email">Email address</label>
              <input id="as-email" className="pt-input" value={str(p, 'email')} disabled />
              <p className="pt-hint">Your email is your login. Contact support to change it.</p>
            </div>
            <div className="pt-field">
              <label htmlFor="as-phone">Phone number</label>
              <input id="as-phone" className="pt-input" value={phoneValue} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <dl className="pt-dl">
              <dt>Account status</dt>
              <dd>
                <Badge value={str(p, 'status')} />
              </dd>
              <dt>Role</dt>
              <dd>{(access?.roles ?? []).map((r) => ROLE_LABEL[r]).join(', ')}</dd>
              <dt>Member since</dt>
              <dd>{fmtDate(p?.created_at)}</dd>
            </dl>
            <p className="pt-subhead">Notification preferences</p>
            <label className="pt-check">
              <input type="checkbox" checked={inappValue} onChange={(e) => setInapp(e.target.checked)} />
              <span>Show notifications inside the academy</span>
            </label>
            <label className="pt-check">
              <input type="checkbox" checked={emailValue} onChange={(e) => setEmail(e.target.checked)} />
              <span>Email me about important updates</span>
            </label>
            <p className="pt-hint">Your email preference is saved. Email delivery needs an email service to be connected by the academy, so for now notifications arrive inside the academy.</p>
            {flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null}
            <div className="pt-form__actions">
              <button type="submit" className="pt-btn pt-btn--primary" disabled={busy}>
                {busy ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </Card>
        <Card title="Change password">
          <form className="pt-form" onSubmit={(e) => void savePassword(e)} noValidate>
            <div className="pt-field">
              <label htmlFor="as-cur">Current password</label>
              <input id="as-cur" className="pt-input" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
            </div>
            <div className="pt-field">
              <label htmlFor="as-new">New password</label>
              <input id="as-new" className="pt-input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
              <p className="pt-hint">At least 8 characters, with a letter and a number.</p>
            </div>
            <div className="pt-field">
              <label htmlFor="as-conf">Confirm new password</label>
              <input id="as-conf" className="pt-input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            {pwFlash ? <Notice kind={pwFlash.kind}>{pwFlash.text}</Notice> : null}
            <div className="pt-form__actions">
              <button type="submit" className="pt-btn pt-btn--primary" disabled={pwBusy}>
                {pwBusy ? 'Changing…' : 'Change password'}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
