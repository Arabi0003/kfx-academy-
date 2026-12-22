import { useEffect, useState } from 'react';
import { select } from '../lib/db';
import { readBlocks } from './blocks';
import type { Block } from './blocks';
import BlockRenderer from './BlockRenderer';

interface Item {
  key: string;
  blocks: Block[];
}

/** Sections created in the control centre. Renders nothing when there are none. */
export default function DynamicSections({ placement }: { placement: 'home_after_hero' | 'home_before_cta' }) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    let alive = true;
    select('public_sections', { anon: true, filters: [['placement', 'eq', placement]], order: { column: 'position' }, limit: 20 })
      .then(({ rows }) => {
        if (alive) setItems(rows.map((r) => ({ key: String(r.key), blocks: readBlocks(r.content) })));
      })
      .catch(() => {
        /* the public homepage must never break because of optional sections */
      });
    return () => {
      alive = false;
    };
  }, [placement]);
  return (
    <>
      {items.map((i) => (
        <section key={i.key} className="section">
          <div className="container">
            <BlockRenderer blocks={i.blocks} />
          </div>
        </section>
      ))}
    </>
  );
}
