import { usePageMeta } from '../hooks/usePageMeta';
import AuthShell from '../components/forms/AuthShell';
import ForgotPasswordForm from '../components/forms/ForgotPasswordForm';

export default function ForgotPasswordPage() {
  usePageMeta({ title: 'Forgot password | KFX Elite Trading Academy', description: 'Request a password reset link for your KFX Elite Trading Academy account.', path: '/forgot-password' });
  return (
    <AuthShell title="Reset your password" lede="Enter your email address and we will send a reset link.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
