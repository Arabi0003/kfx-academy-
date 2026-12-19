import Reveal from '../common/Reveal';
import SectionHeading from '../common/SectionHeading';

const STAGES = [
  { title: 'Entering the financial markets', text: 'The first step into forex trading, about four years ago.' },
  { title: 'Building technical knowledge', text: 'Learning to read charts, structure and key levels.' },
  { title: 'Understanding market psychology', text: 'Studying how fear, greed and patience shape decisions.' },
  { title: 'Liquidity and market structure', text: 'Learning where orders cluster and how price reacts.' },
  { title: 'Refining methodology', text: 'Developing a personal approach around SMC, SNR, trendlines and price action.' },
  { title: 'Building a personal brand', text: 'Sharing knowledge publicly through social media.' },
  { title: 'Developing the KFX community', text: 'Bringing traders together on Telegram to learn and grow.' },
  { title: 'Expanding professional relationships', text: 'Working with platforms such as HFM Markets, Exness Ltd. and FundedNext.' },
  { title: 'An international ambition', text: 'Building a respected international trading brand over the long term.' },
];

export default function JourneyTimeline() {
  return (
    <section id="journey" className="section section--tint">
      <div className="container">
        <SectionHeading eyebrow="The Journey" title="Four years in the markets, one stage at a time." lede="The stages below describe the shape of the journey. Dates and milestones will be added when the founder supplies his full biography." />
        <ol className="timeline">
          {STAGES.map((s, i) => (
            <li key={s.title}>
              <Reveal delay={0.04}>
                <div className="timeline__item">
                  <span className="timeline__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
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
