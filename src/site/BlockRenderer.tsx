import { Link } from 'react-router-dom';
import { safeUrl } from './blocks';
import type { Block } from './blocks';
import '../components/siteBanner.css';

function paragraphs(text: string): string[] {
  return text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}

/** Renders content blocks with the site's own styles. Used on the public pages and in the control centre preview. */
export default function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <div className="cms">
      {blocks.map((b) => {
        switch (b.type) {
          case 'heading':
            return b.level === 3 ? (
              <h3 key={b.id} className="cms__h3">
                {b.text}
              </h3>
            ) : (
              <h2 key={b.id} className="h2 cms__h2">
                {b.text}
              </h2>
            );
          case 'text':
            return (
              <div key={b.id} className="cms__text">
                {paragraphs(b.text).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            );
          case 'image': {
            const url = safeUrl(b.url);
            return url ? (
              <figure key={b.id} className="cms__figure">
                <img src={url} alt={b.alt} loading="lazy" decoding="async" />
                {b.caption ? <figcaption>{b.caption}</figcaption> : null}
              </figure>
            ) : null;
          }
          case 'button': {
            const url = safeUrl(b.url);
            if (!url || !b.label) return null;
            const cls = `btn btn--${b.style} btn--lg`;
            return (
              <p key={b.id} className="cms__button">
                {url.startsWith('/') ? (
                  <Link className={cls} to={url}>
                    <span className="btn__label">{b.label}</span>
                  </Link>
                ) : (
                  <a className={cls} href={url} target="_blank" rel="noopener noreferrer">
                    <span className="btn__label">{b.label}</span>
                  </a>
                )}
              </p>
            );
          }
          case 'list':
            return (
              <ul key={b.id} className="cms__list">
                {b.items.filter(Boolean).map((i, n) => (
                  <li key={n}>{i}</li>
                ))}
              </ul>
            );
          default:
            return <hr key={b.id} className="cms__divider" />;
        }
      })}
    </div>
  );
}
