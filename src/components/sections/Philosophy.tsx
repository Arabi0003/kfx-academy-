import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';

const PRINCIPLES = [
  { name: 'Discipline', text: 'Rules before emotion. A plan you follow even when it is uncomfortable.' },
  { name: 'Strategy', text: 'A defined approach, tested and journaled, not improvised trade by trade.' },
  { name: 'Risk Management', text: 'Capital protection comes first. Every position begins with where you are wrong.' },
  { name: 'Consistency', text: 'Process repeated over time matters more than any single outcome.' },
  { name: 'Education', text: 'Understand why price moves before deciding how to trade it.' },
  { name: 'Continuous Improvement', text: 'Review, refine, repeat. The market keeps teaching those who keep learning.' },
];

export default function Philosophy() {
  return (
    <section id="philosophy" className="section section--tint">
      <div className="container philosophy">
        <div className="philosophy__head">
          <SectionHeading eyebrow="Our Philosophy" title="Six principles behind every lesson." lede="Not slogans, the standards we teach, practise and expect from each other." />
        </div>
        <ol className="principles">
          {PRINCIPLES.map((p, i) => (
            <li key={p.name}>
              <Reveal delay={i * 0.06}>
                <div className="principle">
                  <span className="principle__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{p.name}</h3>
                    <p>{p.text}</p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
