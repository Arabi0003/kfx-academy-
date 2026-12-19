import type { InsightNote } from '../components/cards/InsightCard';

export const INSIGHT_CATEGORIES = ['Fundamentals', 'Technical', 'Risk', 'Psychology'] as const;

/** Manually authored educational notes. No live data, no performance claims. */
export const INSIGHT_NOTES: InsightNote[] = [
  {
    id: 'liquidity',
    category: 'Fundamentals',
    title: 'What liquidity means in the forex market',
    summary: 'Liquidity is where orders cluster. Understanding it helps explain why price often pauses, spikes or reverses at obvious levels.',
    body: [
      'In trading, liquidity describes the resting orders in the market, typically stop-losses and pending orders, that tend to sit above recent highs and below recent lows.',
      'Buy-side liquidity sits above highs and sell-side liquidity below lows. When price briefly moves through such a level and then returns, traders often call it a liquidity sweep.',
      'Recognising these areas helps you decide where a trade idea is invalid, rather than trying to predict direction with certainty.',
    ],
  },
  {
    id: 'structure',
    category: 'Technical',
    title: 'Reading market structure: highs, lows and context',
    summary: 'Structure is the sequence of swing highs and lows. It gives you context before you ever look for an entry.',
    body: [
      'Higher highs with higher lows describe an uptrend; lower highs with lower lows describe a downtrend. Sideways price forms a range.',
      'A break of structure (BOS) suggests continuation, while a change of character (CHoCH) is an early sign that the prevailing direction may be shifting.',
      'Structure provides context, not certainty. It is one input to a plan that always includes risk limits.',
    ],
  },
  {
    id: 'risk',
    category: 'Risk',
    title: 'Why every trade starts with risk',
    summary: 'Before thinking about reward, define where your idea is wrong and what that costs you.',
    body: [
      'Decide where your trade idea is proven wrong, and how much you are willing to lose if it is.',
      'Position size follows from that distance: the further away the stop-loss, the smaller the position must be to keep the loss within your limit.',
      'Keeping each loss small is what allows a trader to stay in the game long enough to improve.',
    ],
  },
  {
    id: 'process',
    category: 'Psychology',
    title: 'Process over outcome',
    summary: 'A good trade is one that followed the plan, not one that happened to make money.',
    body: [
      'A losing trade can be perfectly executed, and a winning trade can break every rule. Judge the process, not the single result.',
      'Fear, greed and impatience show up as skipped rules, moved stop-losses and oversized positions.',
      'A trading journal turns emotions into evidence you can review, learn from and correct.',
    ],
  },
];
