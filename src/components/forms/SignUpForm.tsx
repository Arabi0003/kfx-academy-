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
import { studentSignUpSchema } from '../../lib/portalValidation';
import type { StudentSignUpValues } from '../../lib/portalValidation';

export default function SignUpForm() {
  const { signUp, configured } = useAuth();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StudentSignUpValues>({ resolver: zodResolver(studentSignUpSchema) });

  const onSubmit = async (values: StudentSignUpValues) => {
    setNotice(null);
    const result = await signUp({ name: values.name, email: values.email, password: values.password, phone: values.phone });
    if (!result.ok) {
      setNotice({ kind: 'error', text: result.message });
      return;
    }
    if (result.user) {
      navigate('/portal');
    } else {
      reset();
      setNotice({ kind: 'success', text: result.message ?? 'Account created.' });
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      {!configured ? <NotConnectedNotice /> : null}
      <Field label="Full name" htmlFor="su-name" error={errors.name?.message}>
        <input id="su-name" className="input" type="text" autoComplete="name" aria-invalid={Boolean(errors.name)} {...register('name')} />
      </Field>
      <Field label="Email address" htmlFor="su-email" error={errors.email?.message}>
        <input id="su-email" className="input" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...register('email')} />
      </Field>
      <Field label="Phone number" htmlFor="su-phone" error={errors.phone?.message} hint="Include your country code, for example +2348012345678.">
        <input id="su-phone" className="input" type="tel" autoComplete="tel" aria-invalid={Boolean(errors.phone)} {...register('phone')} />
      </Field>
      <Field label="Password" htmlFor="su-password" error={errors.password?.message} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput id="su-password" autoComplete="new-password" invalid={Boolean(errors.password)} registration={register('password')} />
      </Field>
      <Field label="Confirm password" htmlFor="su-confirm" error={errors.confirm?.message}>
        <PasswordInput id="su-confirm" autoComplete="new-password" invalid={Boolean(errors.confirm)} registration={register('confirm')} />
      </Field>
      <div className="field">
        <label className="check">
          <input type="checkbox" aria-invalid={Boolean(errors.terms)} {...register('terms')} />
          <span>
            I accept the <Link to="/terms">terms and conditions</Link> and the <Link to="/risk-disclaimer">risk disclaimer</Link>. I understand KFX content is educational only and that trading involves a high risk of loss.
          </span>
        </label>
        {errors.terms ? (
          <p className="field__error" role="alert">
            {errors.terms.message}
          </p>
        ) : null}
      </div>
      <AuthNotice notice={notice} />
      <Button type="submit" size="lg" className="form__submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creating account…' : 'Create account'}
      </Button>
      <p className="form__alt">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </form>
  );
}
