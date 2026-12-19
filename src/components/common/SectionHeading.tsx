import Reveal from './Reveal';
import SplitHeading from './SplitHeading';

interface Props {
  eyebrow: string;
  title: string;
  lede?: string;
  align?: 'left' | 'center';
}

export default function SectionHeading({ eyebrow, title, lede, align = 'left' }: Props) {
  return (
    <div className={`section-head section-head--${align}`}>
      <Reveal>
        <p className="eyebrow">{eyebrow}</p>
      </Reveal>
      <SplitHeading text={title} />
      {lede ? (
        <Reveal delay={0.1}>
          <p className="lede">{lede}</p>
        </Reveal>
      ) : null}
    </div>
  );
}
