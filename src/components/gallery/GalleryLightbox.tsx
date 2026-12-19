import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLockBody } from '../../hooks/useLockBody';
import { EASE } from '../../utils/motion';
import type { GalleryItem } from '../../types';

interface Props {
  items: GalleryItem[];
  index: number | null;
  onClose: () => void;
  onChange: (index: number) => void;
}

export default function GalleryLightbox({ items, index, onClose, onChange }: Props) {
  const open = index !== null;
  useLockBody(open);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChange((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onChange((index - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, onClose, onChange]);

  const item = index !== null ? items[index] : null;

  return (
    <AnimatePresence>
      {item && index !== null ? (
        <motion.div
          key="glb"
          className="glb"
          role="dialog"
          aria-modal="true"
          aria-label={item.caption}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          onClick={onClose}
        >
          <button type="button" className="glb__btn glb__close" aria-label="Close gallery" onClick={onClose}>
            <X size={22} />
          </button>
          {items.length > 1 ? (
            <>
              <button
                type="button"
                className="glb__btn glb__prev"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange((index - 1 + items.length) % items.length);
                }}
              >
                <ChevronLeft size={26} />
              </button>
              <button
                type="button"
                className="glb__btn glb__next"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange((index + 1) % items.length);
                }}
              >
                <ChevronRight size={26} />
              </button>
            </>
          ) : null}
          <figure className="glb__figure" onClick={(e) => e.stopPropagation()}>
            <motion.img
              key={item.id}
              src={item.src}
              alt={item.alt}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: EASE }}
            />
            <figcaption>
              {item.caption} · {index + 1} / {items.length}
            </figcaption>
          </figure>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
