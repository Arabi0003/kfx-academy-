import MoreLink from '../common/MoreLink';
import type { SectionProps } from '../../types';
import { Send } from 'lucide-react';
import Button from '../buttons/Button';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import { SOCIAL } from '../../data/site';

const STEPS = [
  { title: 'Join the Telegram community', text: 'Free access through the official KFX Elite Trading Academy channel.' },
  { title: 'Follow the daily updates', text: 'Signals are shared daily alongside community discussion and learning.' },
  { title: 'Apply your own risk management', text: 'Every decision, position size and stop-loss remains yours to manage.' },
];

export default function Signals({ more = false }: SectionProps) {
  return (
    <section id="signals" className="section">
      <div className="container signals">
        <div>
          <SectionHeading eyebrow="Free Daily Signals" title="Free daily signals, shared where the community lives." lede="Free daily trading signals are shared through the KFX Elite Trading Academy Telegram community, so you can follow along and learn in the same place." />
          <Reveal delay={0.1}>
            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span className="steps__no">{i + 1}</span>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.text}</small>
                  </span>
                </li>
              ))}
            </ol>
            <div className="btn-row">
              <Button href={SOCIAL.telegram} size="lg" icon={<Send size={18} />}>Join on Telegram</Button>
            </div>
            <p className="fine">Signals are shared for educational purposes and are not financial advice. No signal is guaranteed. Always manage your risk.</p>
          </Reveal>
        </div>
        <Reveal delay={0.15} className="signals__visual-wrap">
          <div className="signals__visual" aria-hidden="true">
            <span className="pulse pulse--1" />
            <span className="pulse pulse--2" />
            <span className="pulse pulse--3" />
            <span className="signals__core"><Send size={34} /></span>
          </div>
        </Reveal>
        {more ? <MoreLink to="/signals" label="About the free signals" /> : null}
      </div>
    </section>
  );
}
