import type { CSSProperties } from 'react';
import Reveal from '../common/Reveal';

interface Props {
  week: number;
  title: string;
  topics: { day: string; topic: string }[];
  accent: string;
}

export default function WeekCard({ week, title, topics, accent }: Props) {
  return (
    <Reveal className="fill" delay={(week - 1) * 0.08}>
      <article className="week" style={{ '--accent': accent } as CSSProperties}>
        <p className="week__no">Week {week}</p>
        <h3>{title}</h3>
        <ul>
          {topics.map((t) => (
            <li key={t.topic}>
              <span>{t.day}</span>
              {t.topic}
            </li>
          ))}
        </ul>
      </article>
    </Reveal>
  );
}
