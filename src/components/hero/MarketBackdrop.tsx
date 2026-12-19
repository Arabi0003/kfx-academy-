interface Candle {
  x: number;
  open: number;
  close: number;
  high: number;
  low: number;
}

/** Decorative, deterministic candle pattern - not market data. */
function buildCandles(): Candle[] {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let price = 430;
  const list: Candle[] = [];
  for (let i = 0; i < 46; i++) {
    const open = price;
    const close = Math.min(520, Math.max(70, open + (rnd() - 0.56) * 40));
    const high = Math.min(open, close) - rnd() * 16;
    const low = Math.max(open, close) + rnd() * 16;
    list.push({ x: 20 + i * 26, open, close, high, low });
    price = close;
  }
  return list;
}

const CANDLES = buildCandles();
const TREND = CANDLES.map((c) => `${c.x + 6},${c.close}`).join(' ');

export default function MarketBackdrop() {
  return (
    <svg className="backdrop" viewBox="0 0 1220 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="trendGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#22d3ee" stopOpacity="0" />
          <stop offset="0.5" stopColor="#1f6bff" />
          <stop offset="1" stopColor="#e2b24a" />
        </linearGradient>
      </defs>
      {[100, 200, 300, 400, 500].map((y) => (
        <line key={y} x1="0" x2="1220" y1={y} y2={y} className="backdrop__grid" />
      ))}
      {CANDLES.map((c) => {
        const up = c.close < c.open;
        return (
          <g key={c.x} className={up ? 'candle candle--up' : 'candle candle--down'}>
            <line x1={c.x + 6} x2={c.x + 6} y1={c.high} y2={c.low} />
            <rect x={c.x} y={Math.min(c.open, c.close)} width="12" height={Math.max(3, Math.abs(c.open - c.close))} rx="1.5" />
          </g>
        );
      })}
      <polyline points={TREND} pathLength={1} className="backdrop__trend" fill="none" stroke="url(#trendGrad)" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
