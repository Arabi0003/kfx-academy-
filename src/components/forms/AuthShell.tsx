import type { ReactNode } from 'react';
import Reveal from '../common/Reveal';
import { LOGO } from '../../data/assets';

interface Props {
  title: string;
  lede: string;
  children: ReactNode;
}

export default function AuthShell({ title, lede, children }: Props) {
  return (
    <section className="auth">
      <div className="container auth__inner">
        <Reveal>
          <div className="auth__card glass">
            <img className="auth__logo" src={LOGO.small} alt={LOGO.alt} width={96} height={Math.round(96 / LOGO.aspect)} />
            <h1 className="auth__title">{title}</h1>
            <p className="auth__lede">{lede}</p>
            {children}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
