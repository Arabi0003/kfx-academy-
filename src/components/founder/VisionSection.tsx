import { Send } from 'lucide-react';
import Button from '../buttons/Button';
import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import { SOCIAL } from '../../data/site';

const PILLARS = [
  { title: 'Learn', text: 'Education that starts with fundamentals and respects the learner.' },
  { title: 'Share', text: 'A community where knowledge is exchanged openly and honestly.' },
  { title: 'Grow', text: 'Discipline and patience that compound over time.' },
];

export default function VisionSection() {
  return (
    <section id="vision" className="section section--tint">
      <div className="container">
        <SectionHeading eyebrow="Leadership and Vision" title="An environment where traders learn, share and grow together." lede="Khalifa's aim is to build a respected international trading brand and to make a meaningful contribution to the financial markets, one disciplined trader at a time." />
        <ul className="pillars">
          {PILLARS.map((p, i) => (
            <li key={p.title}>
              <Reveal className="fill" delay={i * 0.08}>
                <div className="pillar">
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
        <Reveal>
          <div className="btn-row">
            <Button href={SOCIAL.telegram} size="lg" icon={<Send size={18} />}>
              Join the community
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
