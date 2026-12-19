import { Link } from 'react-router-dom';
import Reveal from './Reveal';
import SplitHeading from './SplitHeading';

interface Props {
  eyebrow: string;
  title: string;
  lede?: string;
}

export default function PageHeader({ eyebrow, title, lede }: Props) {
  return (
    <section className="page-head">
      <div className="container">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{title}</span>
        </nav>
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
        </Reveal>
        <SplitHeading as="h1" text={title} className="h2 page-head__title" />
        {lede ? (
          <Reveal delay={0.1}>
            <p className="lede">{lede}</p>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
