export type Block =
  | { id: string; type: 'heading'; text: string; level: 2 | 3 }
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'image'; url: string; alt: string; caption: string }
  | { id: string; type: 'button'; label: string; url: string; style: 'primary' | 'secondary' }
  | { id: string; type: 'list'; items: string[] }
  | { id: string; type: 'divider' };

export type BlockType = Block['type'];
export const BLOCK_LABEL: Record<BlockType, string> = { heading: 'Heading', text: 'Paragraph', image: 'Image', button: 'Button', list: 'Bullet list', divider: 'Divider' };

/** Only web addresses and site paths are allowed, never javascript: or data: links. */
export function safeUrl(url: string): string | null {
  const u = url.trim();
  if (u.startsWith('/') && !u.startsWith('//')) return u;
  if (/^https:\/\/[^\s]+$/i.test(u)) return u;
  if (/^mailto:[^\s]+$/i.test(u) || /^tel:[+0-9 ()-]+$/i.test(u)) return u;
  return null;
}

let counter = 0;
export function newId(): string {
  counter += 1;
  return `b${Date.now().toString(36)}${counter}`;
}

export function blankBlock(type: BlockType): Block {
  const id = newId();
  switch (type) {
    case 'heading': return { id, type, text: '', level: 2 };
    case 'text': return { id, type, text: '' };
    case 'image': return { id, type, url: '', alt: '', caption: '' };
    case 'button': return { id, type, label: '', url: '', style: 'primary' };
    case 'list': return { id, type, items: [''] };
    default: return { id, type: 'divider' };
  }
}

const o = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
const s = (v: unknown, max = 4000): string => (typeof v === 'string' ? v.slice(0, max) : '');

/** Turns stored JSON back into safe blocks. Unknown or malformed entries are dropped. */
export function readBlocks(raw: unknown): Block[] {
  const list = Array.isArray(o(raw).blocks) ? (o(raw).blocks as unknown[]) : [];
  const out: Block[] = [];
  for (const item of list) {
    const b = o(item);
    const id = s(b.id, 40) || newId();
    switch (b.type) {
      case 'heading': out.push({ id, type: 'heading', text: s(b.text, 200), level: b.level === 3 ? 3 : 2 }); break;
      case 'text': out.push({ id, type: 'text', text: s(b.text) }); break;
      case 'image': out.push({ id, type: 'image', url: s(b.url, 600), alt: s(b.alt, 200), caption: s(b.caption, 300) }); break;
      case 'button': out.push({ id, type: 'button', label: s(b.label, 80), url: s(b.url, 600), style: b.style === 'secondary' ? 'secondary' : 'primary' }); break;
      case 'list': out.push({ id, type: 'list', items: (Array.isArray(b.items) ? b.items : []).map((i) => s(i, 300)).slice(0, 30) }); break;
      case 'divider': out.push({ id, type: 'divider' }); break;
      default: break;
    }
  }
  return out;
}
