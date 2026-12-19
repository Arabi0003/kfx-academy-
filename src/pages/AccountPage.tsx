import { LogOut, Send } from 'lucide-react';
import Button from '../components/buttons/Button';
import Reveal from '../components/common/Reveal';
import { SOCIAL } from '../data/site';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';

export default function AccountPage() {
  usePageMeta({ title: 'My account | KFX Elite Trading Academy', description: 'Your KFX Elite Trading Academy account.', path: '/account' });
  const { user, signOut } = useAuth();
  return (
    <section className="auth">
      <div className="container auth__inner">
        <Reveal>
          <div className="auth__card glass">
            <p className="eyebrow">My account</p>
            <h1 className="auth__title">Welcome, {user?.name ?? 'trader'}.</h1>
            <p className="auth__lede">You are signed in as {user?.email}. More member features will arrive in a later phase.</p>
            <div className="btn-row">
              <Button href={SOCIAL.telegram} size="lg" icon={<Send size={18} />}>Join the Telegram community</Button>
              <Button size="lg" variant="ghost" icon={<LogOut size={18} />} onClick={() => void signOut()}>Sign out</Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
