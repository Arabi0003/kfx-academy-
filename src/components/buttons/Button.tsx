import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Props {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  className?: string;
  href?: string;
  to?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
}

export default function Button({ children, variant = 'primary', size = 'md', icon, className = '', href, to, type = 'button', disabled = false, onClick }: Props) {
  const cls = `btn btn--${variant} btn--${size} ${className}`.trim();
  const external = href ? /^https?:/i.test(href) : false;
  const inner = (
    <>
      <span className="btn__label">{children}</span>
      {icon ? <span className="btn__icon" aria-hidden="true">{icon}</span> : null}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
      <span className="btn__sheen" aria-hidden="true" />
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cls} onClick={onClick}>
        {inner}
      </Link>
    );
  }
  if (href) {
    return (
      <a className={cls} href={href} onClick={onClick} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {inner}
      </a>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled} onClick={onClick}>
      {inner}
    </button>
  );
}
