import { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { BLOCK_LABEL, blankBlock, safeUrl } from '../../../site/blocks';
import type { Block, BlockType } from '../../../site/blocks';
import MediaPicker from '../media/MediaPicker';

const TYPES: BlockType[] = ['heading', 'text', 'image', 'button', 'list', 'divider'];

export function validateBlocks(blocks: Block[]): string | null {
  for (const [i, b] of blocks.entries()) {
    const n = `Block ${i + 1} (${BLOCK_LABEL[b.type]})`;
    if (b.type === 'heading' && !b.text.trim()) return `${n} is empty.`;
    if (b.type === 'text' && !b.text.trim()) return `${n} is empty.`;
    if (b.type === 'image' && !safeUrl(b.url)) return `${n} needs an image from the library or a valid https address.`;
    if (b.type === 'image' && !b.alt.trim()) return `${n} needs alternative text (describe the image for people who cannot see it).`;
    if (b.type === 'button' && (!b.label.trim() || !safeUrl(b.url))) return `${n} needs a label and a valid link (https://, /page, mailto: or tel:).`;
    if (b.type === 'list' && b.items.every((x) => !x.trim())) return `${n} has no items.`;
  }
  return null;
}

export default function BlockEditor({ blocks, onChange }: { blocks: Block[]; onChange: (next: Block[]) => void }) {
  const [adding, setAdding] = useState<BlockType>('text');
  const [pickFor, setPickFor] = useState<string | null>(null);
  const patch = (id: string, change: Partial<Block>) => onChange(blocks.map((b) => (b.id === id ? ({ ...b, ...change } as Block) : b)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    const a = next[i];
    const b = next[j];
    if (!a || !b) return;
    next[i] = b;
    next[j] = a;
    onChange(next);
  };

  return (
    <div className="cc-blocks">
      {blocks.length === 0 ? <p className="pt-hint">No content yet. Add your first block below.</p> : null}
      {blocks.map((b, i) => (
        <section key={b.id} className="cc-block" aria-label={`${BLOCK_LABEL[b.type]} block`}>
          <header>
            <b>{i + 1}. {BLOCK_LABEL[b.type]}</b>
            <span>
              <button type="button" className="pt-iconbtn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
              <button type="button" className="pt-iconbtn" aria-label="Move down" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              <button type="button" className="pt-iconbtn pt-iconbtn--danger" aria-label="Remove block" onClick={() => onChange(blocks.filter((x) => x.id !== b.id))}><Trash2 size={16} /></button>
            </span>
          </header>
          {b.type === 'heading' ? (
            <div className="pt-form__grid">
              <div className="pt-field pt-field--wide"><label>Heading text</label><input className="pt-input" value={b.text} maxLength={200} onChange={(e) => patch(b.id, { text: e.target.value })} /></div>
              <div className="pt-field"><label>Size</label><select className="pt-input" value={b.level} onChange={(e) => patch(b.id, { level: e.target.value === '3' ? 3 : 2 })}><option value="2">Large</option><option value="3">Medium</option></select></div>
            </div>
          ) : null}
          {b.type === 'text' ? (
            <div className="pt-field"><label>Text</label><textarea className="pt-input" rows={6} value={b.text} maxLength={4000} onChange={(e) => patch(b.id, { text: e.target.value })} /><p className="pt-hint">Leave a blank line to start a new paragraph. HTML is not allowed.</p></div>
          ) : null}
          {b.type === 'image' ? (
            <div className="pt-form__grid">
              <div className="pt-field pt-field--wide">
                <label>Image address</label>
                <div className="pt-assign">
                  <input className="pt-input" value={b.url} placeholder="https://…" onChange={(e) => patch(b.id, { url: e.target.value })} />
                  <button type="button" className="pt-btn" onClick={() => setPickFor(b.id)}>Choose from library</button>
                </div>
                {safeUrl(b.url) ? <img className="cc-thumb" src={b.url} alt="" loading="lazy" /> : null}
              </div>
              <div className="pt-field"><label>Alternative text</label><input className="pt-input" value={b.alt} maxLength={200} onChange={(e) => patch(b.id, { alt: e.target.value })} /></div>
              <div className="pt-field"><label>Caption (optional)</label><input className="pt-input" value={b.caption} maxLength={300} onChange={(e) => patch(b.id, { caption: e.target.value })} /></div>
            </div>
          ) : null}
          {b.type === 'button' ? (
            <div className="pt-form__grid">
              <div className="pt-field"><label>Button label</label><input className="pt-input" value={b.label} maxLength={80} onChange={(e) => patch(b.id, { label: e.target.value })} /></div>
              <div className="pt-field"><label>Link</label><input className="pt-input" value={b.url} placeholder="/contact or https://…" onChange={(e) => patch(b.id, { url: e.target.value })} /></div>
              <div className="pt-field"><label>Style</label><select className="pt-input" value={b.style} onChange={(e) => patch(b.id, { style: e.target.value === 'secondary' ? 'secondary' : 'primary' })}><option value="primary">Gold</option><option value="secondary">Blue</option></select></div>
            </div>
          ) : null}
          {b.type === 'list' ? (
            <div className="pt-field"><label>Items (one per line)</label><textarea className="pt-input" rows={5} value={b.items.join('\n')} onChange={(e) => patch(b.id, { items: e.target.value.split('\n').slice(0, 30) })} /></div>
          ) : null}
          {b.type === 'divider' ? <p className="pt-hint">A thin dividing line.</p> : null}
        </section>
      ))}
      <div className="cc-addblock">
        <select className="pt-input" aria-label="Block type" value={adding} onChange={(e) => setAdding(e.target.value as BlockType)}>
          {TYPES.map((t) => (<option key={t} value={t}>{BLOCK_LABEL[t]}</option>))}
        </select>
        <button type="button" className="pt-btn pt-btn--primary" onClick={() => onChange([...blocks, blankBlock(adding)])}>Add block</button>
      </div>
      {pickFor ? (
        <MediaPicker
          onClose={() => setPickFor(null)}
          onPick={(m) => {
            patch(pickFor, { url: String(m.url ?? ''), alt: String(m.alt_text ?? '') } as Partial<Block>);
            setPickFor(null);
          }}
        />
      ) : null}
    </div>
  );
}
