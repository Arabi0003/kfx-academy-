import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '../buttons/Button';
import Field from './Field';
import PasswordInput from './PasswordInput';
import AuthNotice, { NotConnectedNotice } from './AuthNotice';
import type { NoticeState } from './AuthNotice';
import { useAuth } from '../../hooks/useAuth';
import { loginSchema } from '../../lib/validation';
import type { LoginValues } from '../../lib/validation';

export default function LoginForm() {
  const { signIn, configured } = useAuth();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setNotice(null);
    const result = await signIn(values.email, values.password);
    if (result.ok) navigate('/account');
    else setNotice({ kind: 'error', text: result.message });
  };

  return (
    <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      {!configured ? <NotConnectedNotice /> : null}
      <Field label="Email address" htmlFor="login-email" error={errors.email?.message}>
        <input id="login-email" className="input" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...register('email')} />
      </Field>
      <Field label="Password" htmlFor="login-password" error={errors.password?.message}>
        <PasswordInput id="login-password" autoComplete="current-password" invalid={Boolean(errors.password)} registration={register('password')} />
      </Field>
      <p className="form__forgot">
        <Link to="/forgot-password">Forgot your password?</Link>
      </p>
      <AuthNotice notice={notice} />
      <Button type="submit" size="lg" className="form__submit" disabled={isSubmitting}>
        {isSubmitting ? 'Logging in…' : 'Login'}
      </Button>
      <p className="form__alt">
        New to KFX? <Link to="/sign-up">Create an account</Link>
      </p>
    </form>
  );
}
