import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';
import { select } from '../lib/db';
import { readBlocks } from './blocks';
import type { Block } from './blocks';
import BlockRenderer from './BlockRenderer';

interface Loaded {
  title: string;
  description: string;
  blocks: Block[];
}

/** A page created in the control centre, served at /p/<slug>. Only published pages are visible. */
export default function CmsPage() {
  const { slug = '' } = useParams();
  const [state, setState] = useState<'loading' | 'missing' | Loaded>('loading');
  useEffect(() => {
    let alive = true;
    setState('loading');
    select('public_pages', { anon: true, filters: [['slug', 'eq', slug]], limit: 1 })
      .then(({ rows }) => {
        if (!alive) return;
        const r = rows[0];
        setState(r ? { title: String(r.seo_title || r.title), description: String(r.seo_description ?? ''), blocks: readBlocks(r.content) } : 'missing');
      })
      .catch(() => {
        if (alive) setState('missing');
      });
    return () => {
      alive = false;
    };
  }, [slug]);
  const loaded = typeof state === 'object' ? state : null;
  usePageMeta({
    title: loaded ? `${loaded.title} | KFX Elite Trading Academy` : 'KFX Elite Trading Academy',
    description: loaded?.description || 'KFX Elite Trading Academy',
    path: `/p/${slug}`,
  });

  if (state === 'loading') return <div className="route-wait" role="status">Loading…</div>;
  if (state === 'missing') {
    return (
      <section className="section">
        <div className="container cms">
          <h1 className="h2">Page not found</h1>
          <p>This page does not exist or is not published.</p>
          <Link className="btn btn--primary btn--lg" to="/">
            <span className="btn__label">Back to the home page</span>
          </Link>
        </div>
      </section>
    );
  }
  return (
    <section className="section">
      <div className="container">
        <h1 className="h1 cms__title">{state.title}</h1>
        <BlockRenderer blocks={state.blocks} />
      </div>
    </section>
  );
}
