import { useState } from 'react';
import type { FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { Modal, Notice } from '../../components/portal/ui';
import { callFunction, errorMessage } from '../../lib/db';

export default function RegisterStudent({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="pt-btn pt-btn--primary" onClick={() => setOpen(true)}>
        <UserPlus size={16} aria-hidden="true" /> Register student
      </button>
      {open ? (
        <RegisterForm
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

function RegisterForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError('Enter the student’s full name.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return setError('The temporary password needs at least 8 characters with a letter and a number.');
    try {
      setBusy(true);
      await callFunction('admin-create-student', { full_name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), password });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Register a student" onClose={onClose}>
      <form className="pt-form" onSubmit={(e) => void submit(e)} noValidate>
        <p className="pt-hint">The account is created already approved. Give the student the temporary password privately and ask them to change it after their first login.</p>
        <div className="pt-field">
          <label htmlFor="rs-name">Full name</label>
          <input id="rs-name" className="pt-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </div>
        <div className="pt-field">
          <label htmlFor="rs-email">Email address</label>
          <input id="rs-email" className="pt-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
        </div>
        <div className="pt-field">
          <label htmlFor="rs-phone">Phone number</label>
          <input id="rs-phone" className="pt-input" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="off" />
        </div>
        <div className="pt-field">
          <label htmlFor="rs-pass">Temporary password</label>
          <input id="rs-pass" className="pt-input" type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <div className="pt-form__actions">
          <button type="button" className="pt-btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="pt-btn pt-btn--primary" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
