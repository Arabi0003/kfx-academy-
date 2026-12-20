import { useEffect, useId } from 'react';
import type { ReactNode } from 'react';
import { Info, X } from 'lucide-react';
import { useLockBody } from '../../hooks/useLockBody';
import { titleCase } from '../../lib/format';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="pt-pagehead">
      <div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="pt-pagehead__actions">{actions}</div> : null}
    </header>
  );
}

export function Card({ title, actions, children, className }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`pt-card ${className ?? ''}`}>
      {title || actions ? (
        <div className="pt-card__head">
          {title ? <h2>{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StatCard({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'gold' | 'blue' | 'green' | 'red' }) {
  return (
    <div className={`pt-stat ${tone ? `pt-stat--${tone}` : ''}`}>
      <p className="pt-stat__label">{label}</p>
      <p className="pt-stat__value">{value}</p>
      {hint ? <p className="pt-stat__hint">{hint}</p> : null}
    </div>
  );
}

const GOOD = ['active', 'published', 'approved', 'completed', 'open', 'resolved', 'yes', 'true', 'hit_tp'];
const WARN = ['pending', 'draft', 'in_progress', 'normal', 'high'];
const BAD = ['suspended', 'rejected', 'cancelled', 'hit_sl', 'dropped'];

export function Badge({ value }: { value: unknown }) {
  const text = value === null || value === undefined || value === '' ? '-' : String(value);
  const key = text.toLowerCase();
  const tone = GOOD.includes(key) ? 'good' : WARN.includes(key) ? 'warn' : BAD.includes(key) ? 'bad' : 'muted';
  return <span className={`pt-badge pt-badge--${tone}`}>{titleCase(text)}</span>;
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="pt-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="pt-skeleton__line" style={{ width: `${95 - ((i * 13) % 40)}%` }} />
      ))}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="pt-empty">
      <p className="pt-empty__title">{title}</p>
      {text ? <p className="pt-empty__text">{text}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="pt-error" role="alert">
      <Info size={20} aria-hidden="true" />
      <p>{message}</p>
      {onRetry ? (
        <button type="button" className="pt-btn pt-btn--sm" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function Notice({ kind, children }: { kind: 'success' | 'error' | 'info'; children: ReactNode }) {
  return (
    <p className={`pt-notice pt-notice--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="pt-progress" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Progress'}>
      <span style={{ width: `${v}%` }} />
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const titleId = useId();
  useLockBody(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="pt-modal" role="presentation">
      <button type="button" className="pt-modal__backdrop" aria-label="Close" onClick={onClose} />
      <div className={`pt-modal__box ${wide ? 'pt-modal__box--wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="pt-modal__head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="pt-iconbtn" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="pt-modal__body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog(props: {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title={props.title} onClose={props.onCancel}>
      <p className="pt-confirm__text">{props.message}</p>
      <div className="pt-form__actions">
        <button type="button" className="pt-btn" onClick={props.onCancel} disabled={props.busy}>
          Cancel
        </button>
        <button type="button" className={`pt-btn ${props.danger ? 'pt-btn--danger' : 'pt-btn--primary'}`} onClick={props.onConfirm} disabled={props.busy}>
          {props.busy ? 'Working…' : props.confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function BarChart({ data, height = 160 }: { data: Array<{ label: string; value: number }>; height?: number }) {
  if (data.length === 0) return <EmptyState title="No data for this period" />;
  const max = Math.max(1, ...data.map((d) => d.value));
  const width = Math.max(280, data.length * 34);
  const barW = Math.min(26, (width - 20) / data.length - 8);
  return (
    <div className="pt-chart" role="img" aria-label="Bar chart">
      <svg viewBox={`0 0 ${width} ${height + 30}`} width="100%" preserveAspectRatio="xMinYMid meet">
        {data.map((d, i) => {
          const h = Math.max(2, (d.value / max) * height);
          const x = 10 + i * ((width - 20) / data.length) + 4;
          return (
            <g key={`${d.label}-${i}`}>
              <rect x={x} y={height - h} width={barW} height={h} rx={4} className="pt-chart__bar" />
              <text x={x + barW / 2} y={height - h - 5} textAnchor="middle" className="pt-chart__val">
                {d.value}
              </text>
              <text x={x + barW / 2} y={height + 16} textAnchor="middle" className="pt-chart__lbl">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function Disclaimer() {
  return (
    <p className="pt-disclaimer">
      Educational analysis only. Nothing here is financial advice, and no signal is guaranteed to be profitable. Trading carries a high risk of loss, so never risk money you cannot afford to lose.
    </p>
  );
}
