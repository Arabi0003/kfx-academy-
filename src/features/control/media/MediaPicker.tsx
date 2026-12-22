import { useState } from 'react';
import { Modal, EmptyState, ErrorState, Skeleton } from '../../../components/portal/ui';
import { useAsync } from '../../../hooks/useAsync';
import { cleanSearch, select } from '../../../lib/db';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';

/** Choose an image from the media library. */
export default function MediaPicker({ onPick, onClose }: { onPick: (row: Row) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const list = useAsync(() => select('media_library', { order: { column: 'created_at', ascending: false }, limit: 60, or: cleanSearch(q) ? `name.ilike.*${cleanSearch(q)}*,alt_text.ilike.*${cleanSearch(q)}*` : undefined }), [q]);
  return (
    <Modal title="Choose an image" onClose={onClose} wide>
      <div className="pt-field">
        <label htmlFor="mp-q" className="pt-sr">Search</label>
        <input id="mp-q" className="pt-input" type="search" placeholder="Search the media library…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : null}
      {list.loading && !list.data ? <Skeleton rows={4} /> : (list.data?.rows ?? []).length === 0 ? (
        <EmptyState title="No images yet" text="Upload images in the Media library first." />
      ) : (
        <ul className="cc-mediagrid cc-mediagrid--pick">
          {(list.data?.rows ?? []).map((m) => (
            <li key={str(m, 'id')}>
              <button type="button" onClick={() => onPick(m)}>
                <img src={str(m, 'url')} alt={str(m, 'alt_text')} loading="lazy" decoding="async" />
                <span>{str(m, 'name')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
