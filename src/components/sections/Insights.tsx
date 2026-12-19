import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import { useMemo, useState } from 'react';
import SectionHeading from '../common/SectionHeading';
import Reveal from '../common/Reveal';
import InsightCard from '../cards/InsightCard';
import { INSIGHT_CATEGORIES, INSIGHT_NOTES } from '../../data/insights';

export default function Insights({ more = false }: SectionProps) {
  const [filter, setFilter] = useState<string>('All');
  const notes = useMemo(() => (filter === 'All' ? INSIGHT_NOTES : INSIGHT_NOTES.filter((n) => n.category === filter)), [filter]);

  return (
    <section id="insights" className="section section--tint">
      <div className="container">
        <SectionHeading eyebrow="Market Insights" title="Educational notes to sharpen how you read the market." lede="Short, practical explanations of the ideas behind our lessons." />
        <Reveal>
          <div className="filters" role="group" aria-label="Filter notes by category">
            {['All', ...INSIGHT_CATEGORIES].map((c) => (
              <button key={c} type="button" className={`filters__chip ${filter === c ? 'is-active' : ''}`} aria-pressed={filter === c} onClick={() => setFilter(c)}>
                {c}
              </button>
            ))}
          </div>
        </Reveal>
        <div className="insights">
          {notes.map((n, i) => (
            <InsightCard key={n.id} note={n} featured={i === 0 && filter === 'All'} />
          ))}
        </div>
        <p className="fine">Educational content only. These notes are not trade recommendations or financial advice.</p>
        {more ? <MoreLink to="/market-insights" label="Read more insights" /> : null}
      </div>
    </section>
  );
}
