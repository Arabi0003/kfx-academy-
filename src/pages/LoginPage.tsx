import { usePageMeta } from '../hooks/usePageMeta';
import AuthShell from '../components/forms/AuthShell';
import LoginForm from '../components/forms/LoginForm';

export default function LoginPage() {
  usePageMeta({ title: 'Login | KFX Elite Trading Academy', description: 'Log in to your KFX Elite Trading Academy account.', path: '/login' });
  return (
    <AuthShell title="Welcome back" lede="Log in to your KFX Elite Trading Academy account.">
      <LoginForm />
    </AuthShell>
  );
}
