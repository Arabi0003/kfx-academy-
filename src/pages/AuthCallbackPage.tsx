import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

export default function AuthCallbackPage() {
  usePageMeta({
    title: 'Account verification | KFX Elite Trading Academy',
    description: 'Continue to your KFX Elite Trading Academy account.',
    path: '/auth/callback',
  });

  return (
    <section className="auth">
      <div className="container auth__inner">
        <div className="auth__card glass">
          <p className="eyebrow">Account verification</p>
          <h1 className="auth__title">Email link opened</h1>
          <p className="auth__lede">
            If you followed an account confirmation link, return to the academy
            and sign in. If verification is still pending, check your email
            provider's confirmation page.
          </p>
          <div className="btn-row">
            <Link to="/login" className="btn btn--primary btn--lg">
              Continue to login
            </Link>
            <Link to="/" className="btn btn--ghost btn--lg">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
