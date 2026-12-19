import { Info } from 'lucide-react';
import Reveal from '../common/Reveal';
import PageHeader from '../common/PageHeader';
import { LEGAL_UPDATED } from '../../data/legal';
import type { LegalDoc } from '../../data/legal';
import { usePageMeta } from '../../hooks/usePageMeta';

export default function LegalPage({ doc }: { doc: LegalDoc }) {
  usePageMeta({ title: `${doc.title} | KFX Elite Trading Academy`, description: doc.description, path: doc.path });
  return (
    <>
      <PageHeader eyebrow={doc.eyebrow} title={doc.title} lede={doc.lede} />
      <section className="section">
        <div className="container legal">
          <p className="legal__date">Last updated: {LEGAL_UPDATED}</p>
          <p className="notice notice--info legal__review">
            <Info size={18} aria-hidden="true" />
            <span>{doc.review}</span>
          </p>
          {doc.sections.map((s, i) => (
            <Reveal key={s.heading} delay={i < 3 ? i * 0.05 : 0}>
              <article className="legal__block">
                <h2>{s.heading}</h2>
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
