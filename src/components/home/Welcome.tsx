import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';
import MoreLink from '../common/MoreLink';

const FACTS = [
  { value: '4 weeks', label: 'Beginner programme' },
  { value: '3 classes', label: 'Every week' },
  { value: '90 minutes', label: 'Per class, 7:00 to 8:30 PM WAT' },
  { value: 'Free', label: 'Daily signals on Telegram' },
];

export default function Welcome() {
  return (
    <section id="academy" className="section">
      <div className="container welcome">
        <div>
          <SectionHeading eyebrow="Welcome" title="A serious place to learn how markets work." lede="KFX Elite Trading Academy teaches trading the way a good school teaches any discipline: step by step, with structure, practice and honest review." />
          <Reveal delay={0.1}>
            <p className="body-copy">
              Founded by Abubakar Abdullahi Balami, known as Khalifa, the academy brings education, mentorship and a learning community together. We teach risk management before reward, and we never promise profits.
            </p>
            <MoreLink to="/about" label="About the academy" />
          </Reveal>
        </div>
        <Reveal delay={0.15} className="fill">
          <ul className="facts-grid" aria-label="The beginner programme at a glance">
            {FACTS.map((f) => (
              <li key={f.label}>
                <strong>{f.value}</strong>
                <span>{f.label}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
