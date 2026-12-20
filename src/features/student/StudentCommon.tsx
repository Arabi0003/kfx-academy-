import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Download, ExternalLink } from 'lucide-react';
import { Badge, ProgressBar } from '../../components/portal/ui';
import { errorMessage } from '../../lib/db';
import { percent } from '../../lib/format';
import { str } from '../../lib/rows';
import type { Row } from '../../lib/rows';
import { signedUrl } from '../../lib/storage';

/** A link to a downloadable file (private bucket, opened with a short-lived signed link) or an external page. */
export function MaterialLink({ title, filePath, externalUrl }: { title: string; filePath?: string; externalUrl?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (externalUrl) {
    return (
      <a className="pt-btn pt-btn--sm" href={externalUrl} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={14} aria-hidden="true" /> {title}
      </a>
    );
  }
  if (!filePath) return null;
  return (
    <span>
      <button
        type="button"
        className="pt-btn pt-btn--sm"
        disabled={busy}
        onClick={async () => {
          try {
            setBusy(true);
            setError(null);
            const url = await signedUrl('learning-materials', filePath);
            window.open(url, '_blank', 'noopener,noreferrer');
          } catch (e) {
            setError(errorMessage(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Download size={14} aria-hidden="true" /> {busy ? 'Opening…' : title}
      </button>
      {error ? <small className="pt-error-inline">{error}</small> : null}
    </span>
  );
}

export function CourseCard({ course, done, total, footer }: { course: Row; done?: number; total?: number; footer?: ReactNode }) {
  const thumb = str(course, 'thumbnail_url');
  return (
    <article className="pt-course">
      <div className="pt-course__thumb">{thumb ? <img src={thumb} alt="" loading="lazy" decoding="async" width={480} height={270} /> : <span aria-hidden="true">KFX</span>}</div>
      <div className="pt-course__body">
        <p className="pt-course__meta">
          <Badge value={str(course, 'level')} />
        </p>
        <h3>{str(course, 'title')}</h3>
        {str(course, 'summary') ? <p className="pt-course__sum">{str(course, 'summary')}</p> : null}
        {total !== undefined && done !== undefined ? (
          <>
            <ProgressBar value={percent(done, total)} label={`${str(course, 'title')} progress`} />
            <p className="pt-course__prog">
              {done} of {total} lessons · {percent(done, total)}%
            </p>
          </>
        ) : null}
        {footer}
      </div>
    </article>
  );
}

export function ContinueLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="pt-btn pt-btn--primary pt-btn--sm" to={to}>
      {children}
    </Link>
  );
}

export function Paragraphs({ text }: { text: string }) {
  const parts = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="pt-prose">
      {parts.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

function videoEmbed(src: string): { kind: 'iframe' | 'file' | 'link'; url: string } {
  try {
    const u = new URL(src);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return { kind: 'iframe', url: `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}?rel=0` };
    if (host.endsWith('youtube.com')) {
      const id = u.pathname === '/watch' ? (u.searchParams.get('v') ?? '') : (u.pathname.split('/')[2] ?? '');
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return { kind: 'iframe', url: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
    }
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0] ?? '';
      if (/^\d+$/.test(id)) return { kind: 'iframe', url: `https://player.vimeo.com/video/${id}` };
    }
    if (/\.(mp4|webm)$/i.test(u.pathname)) return { kind: 'file', url: src };
  } catch {
    /* not a valid link */
  }
  return { kind: 'link', url: src };
}

export function VideoEmbed({ src, title }: { src: string; title: string }) {
  const v = videoEmbed(src);
  if (v.kind === 'iframe') {
    return (
      <div className="pt-video">
        <iframe src={v.url} title={title} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      </div>
    );
  }
  if (v.kind === 'file') {
    return (
      <div className="pt-video">
        <video src={v.url} controls playsInline preload="metadata" />
      </div>
    );
  }
  return (
    <a className="pt-btn" href={v.url} target="_blank" rel="noopener noreferrer">
      <ExternalLink size={16} aria-hidden="true" /> Open the video
    </a>
  );
}
