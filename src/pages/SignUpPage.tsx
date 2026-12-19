import { usePageMeta } from '../hooks/usePageMeta';
import AuthShell from '../components/forms/AuthShell';
import SignUpForm from '../components/forms/SignUpForm';

export default function SignUpPage() {
  usePageMeta({ title: 'Sign up | KFX Elite Trading Academy', description: 'Create a KFX Elite Trading Academy account.', path: '/sign-up' });
  return (
    <AuthShell title="Create your account" lede="Join the KFX Elite Trading Academy community.">
      <SignUpForm />
    </AuthShell>
  );
}
