import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { usePageMeta } from '../hooks/usePageMeta';
import AuthShell from '../components/forms/AuthShell';
import Field from '../components/forms/Field';
import PasswordInput from '../components/forms/PasswordInput';
import AuthNotice from '../components/forms/AuthNotice';
import type { NoticeState } from '../components/forms/AuthNotice';
import Button from '../components/buttons/Button';
import { completeRecovery } from '../lib/authApi';
import { newPasswordSchema } from '../lib/portalValidation';
import type { NewPasswordValues } from '../lib/portalValidation';

function readRecovery(): { token: string | null; problem: string | null } {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const token = params.get('access_token');
  if (token && params.get('type') === 'recovery') return { token, problem: null };
  return { token: null, problem: params.get('error_description') };
}

export default function ResetPasswordPage() {
  usePageMeta({ title: 'Choose a new password | KFX Elite Trading Academy', description: 'Choose a new password for your KFX Elite Trading Academy account.', path: '/reset-password' });
  const [{ token, problem }] = useState(readRecovery);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({ resolver: zodResolver(newPasswordSchema) });

  useEffect(() => {
    // remove the temporary token from the address bar and browser history
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const onSubmit = async (values: NewPasswordValues) => {
    if (!token) return;
    setNotice(null);
    const result = await completeRecovery(token, values.password);
    if (result.ok) setDone(true);
    else setNotice({ kind: 'error', text: result.message });
  };

  return (
    <AuthShell title="Choose a new password" lede="Pick a strong password you have not used elsewhere.">
      {!token ? (
        <div className="form">
          <p className="notice notice--error" role="alert">
            {problem ?? 'This reset link is invalid or has expired.'}
          </p>
          <Button to="/forgot-password" size="lg">
            Request a new link
          </Button>
        </div>
      ) : done ? (
        <div className="form">
          <p className="notice notice--success" role="status">
            Your password was changed. You can now log in.
          </p>
          <Button to="/login" size="lg">
            Continue to login
          </Button>
        </div>
      ) : (
        <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="New password" htmlFor="rp-password" error={errors.password?.message} hint="At least 8 characters, with a letter and a number.">
            <PasswordInput id="rp-password" autoComplete="new-password" invalid={Boolean(errors.password)} registration={register('password')} />
          </Field>
          <Field label="Confirm new password" htmlFor="rp-confirm" error={errors.confirm?.message}>
            <PasswordInput id="rp-confirm" autoComplete="new-password" invalid={Boolean(errors.confirm)} registration={register('confirm')} />
          </Field>
          <AuthNotice notice={notice} />
          <Button type="submit" size="lg" className="form__submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save new password'}
          </Button>
          <p className="form__alt">
            <Link to="/login">Back to login</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
