import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface InsightNote {
  id: string;
  category: string;
  title: string;
  summary: string;
  body: string[];
}

interface Props {
  note: InsightNote;
  featured?: boolean;
}

export default function InsightCard({ note, featured = false }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <article className={`insight ${featured ? 'insight--featured' : ''}`}>
      <p className="insight__cat">{note.category}</p>
      <h3>{note.title}</h3>
      <p className="insight__sum">{note.summary}</p>
      {open ? (
        <div id={panelId} className="insight__body">
          {note.body.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
      ) : null}
      <button type="button" className="insight__toggle" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen((v) => !v)}>
        {open ? <Minus size={16} /> : <Plus size={16} />}
        {open ? 'Show less' : 'Read the note'}
      </button>
    </article>
  );
}
