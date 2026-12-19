import type { CSSProperties } from 'react';
import Reveal from '../common/Reveal';

interface Props {
  name: string;
  kind: string;
  accent: string;
  index: number;
}

export default function PartnerCard({ name, kind, accent, index }: Props) {
  return (
    <Reveal className="fill" delay={index * 0.1}>
      <article className="partner glass" style={{ '--accent': accent } as CSSProperties}>
        <p className="partner__kind">{kind}</p>
        <p className="partner__name brand-font">{name}</p>
        <p className="partner__note">Professional relationship of the founder</p>
      </article>
    </Reveal>
  );
}
