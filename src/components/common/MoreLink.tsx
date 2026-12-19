import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Reveal from './Reveal';

export default function MoreLink({ to, label }: { to: string; label: string }) {
  return (
    <Reveal className="more-row">
      <Link to={to} className="more">
        {label}
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </Reveal>
  );
}
