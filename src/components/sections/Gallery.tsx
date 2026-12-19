import { useMemo, useState } from 'react';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import MoreLink from '../common/MoreLink';
import GalleryLightbox from '../gallery/GalleryLightbox';
import { GALLERY_CATEGORIES, GALLERY_ITEMS } from '../../data/gallery';
import { SHOW_FUNDEDNEXT_PHOTO } from '../../data/site';
import type { SectionProps } from '../../types';

interface Props extends SectionProps {
  /** Show every photo with category filters (the Gallery page). */
  full?: boolean;
}

export default function Gallery({ more = false, full = false }: Props) {
  const [filter, setFilter] = useState<string>('All');
  const [index, setIndex] = useState<number | null>(null);

  const pool = useMemo(() => {
    const visible = GALLERY_ITEMS.filter((i) => SHOW_FUNDEDNEXT_PHOTO || i.id !== 'event');
    return full ? visible : visible.slice(0, 6);
  }, [full]);
  const items = useMemo(() => (filter === 'All' ? pool : pool.filter((i) => i.category === filter)), [filter, pool]);

  return (
    <section id="gallery" className="section">
      <div className="container">
        <SectionHeading eyebrow="Gallery" title="Moments from the KFX journey." lede="A look at the founder and the people behind the academy. Tap any photo to view it full screen." />

        {full ? (
          <Reveal>
            <div className="filters" role="group" aria-label="Filter photos by category">
              {GALLERY_CATEGORIES.map((c) => (
                <button key={c} type="button" className={`filters__chip ${filter === c ? 'is-active' : ''}`} aria-pressed={filter === c} onClick={() => setFilter(c)}>
                  {c}
                </button>
              ))}
            </div>
          </Reveal>
        ) : null}

        <div className="gallery">
          {items.map((item, i) => (
            <Reveal key={item.id} className="gallery__cell" delay={(i % 3) * 0.08}>
              <button type="button" className="gallery__item" onClick={() => setIndex(i)} aria-label={`Open photo: ${item.caption}`}>
                <img src={item.src} alt={item.alt} width={item.width} height={item.height} loading="lazy" decoding="async" />
                <span className="gallery__cap">{item.caption}</span>
              </button>
            </Reveal>
          ))}
        </div>

        <GalleryLightbox items={items} index={index} onClose={() => setIndex(null)} onChange={setIndex} />
        {more ? <MoreLink to="/gallery" label="View the full gallery" /> : null}
      </div>
    </section>
  );
}
