import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';

const AREAS = [
  { name: 'Market Structure', text: 'Reading swing highs and lows to understand direction and context.' },
  { name: 'Liquidity', text: 'Understanding where orders cluster and how price reacts to them.' },
  { name: 'Price Action', text: 'Interpreting candle behaviour without relying on lagging tools.' },
  { name: 'Smart Money Concepts', text: 'Order blocks, fair value gaps and shifts in structure such as BOS and CHoCH.' },
  { name: 'Support and Resistance', text: 'Using key levels to frame entries and invalidation.' },
  { name: 'Trendlines', text: 'Visualising direction and momentum with simple, honest lines.' },
  { name: 'Technical Analysis', text: 'Weighing probabilities from charts, never certainties.' },
  { name: 'Trading Psychology', text: 'Managing fear, greed and impatience so the plan survives real conditions.' },
  { name: 'Risk Management', text: 'Stop-loss placement, position size and risk-to-reward planning.' },
];

export default function ExperienceAreas() {
  return (
    <section id="experience" className="section">
      <div className="container">
        <SectionHeading eyebrow="Trading Experience" title="Nine areas of the market, studied and taught." lede="These are the subjects Khalifa works with and teaches. No performance figures are claimed on this website." />
        <ul className="areas">
          {AREAS.map((a, i) => (
            <li key={a.name}>
              <Reveal className="fill" delay={(i % 3) * 0.07}>
                <div className="area">
                  <span className="area__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{a.name}</h3>
                  <p>{a.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
