import type { ReactNode } from 'react';
import Reveal from '../common/Reveal';
import { spotlightMove } from '../../hooks/useSpotlight';

interface Props {
  icon: ReactNode;
  title: string;
  text: string;
  index: number;
}

export default function ServiceCard({ icon, title, text, index }: Props) {
  return (
    <Reveal className="fill" delay={(index % 4) * 0.07}>
      <article className="service glass" onPointerMove={spotlightMove}>
        <span className="service__icon">{icon}</span>
        <span className="service__no" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <h3>{title}</h3>
        <p>{text}</p>
      </article>
    </Reveal>
  );
}
