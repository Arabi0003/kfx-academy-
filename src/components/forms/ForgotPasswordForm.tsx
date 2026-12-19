import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '../buttons/Button';
import Field from './Field';
import AuthNotice, { NotConnectedNotice } from './AuthNotice';
import type { NoticeState } from './AuthNotice';
import { useAuth } from '../../hooks/useAuth';
import { forgotSchema } from '../../lib/validation';
import type { ForgotValues } from '../../lib/validation';

export default function ForgotPasswordForm() {
  const { resetPassword, configured } = useAuth();
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (values: ForgotValues) => {
    setNotice(null);
    const result = await resetPassword(values.email);
    setNotice(result.ok ? { kind: 'success', text: result.message ?? 'Check your email.' } : { kind: 'error', text: result.message });
  };

  return (
    <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      {!configured ? <NotConnectedNotice /> : null}
      <Field label="Email address" htmlFor="fp-email" error={errors.email?.message}>
        <input id="fp-email" className="input" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...register('email')} />
      </Field>
      <AuthNotice notice={notice} />
      <Button type="submit" size="lg" className="form__submit" disabled={isSubmitting}>
        {isSubmitting ? 'Sending…' : 'Send reset link'}
      </Button>
      <p className="form__alt">
        Remembered it? <Link to="/login">Back to login</Link>
      </p>
    </form>
  );
}
