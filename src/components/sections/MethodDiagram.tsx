export type MethodId = 'structure' | 'snr' | 'trendlines' | 'priceaction' | 'smc' | 'ta';

interface Props {
  id: MethodId;
  label: string;
}

export default function MethodDiagram({ id, label }: Props) {
  return (
    <svg className="diagram" viewBox="0 0 320 170" role="img" aria-label={label}>
      <g className="diagram__grid" aria-hidden="true">
        {[34, 68, 102, 136].map((y) => (
          <line key={y} x1="0" x2="320" y1={y} y2={y} />
        ))}
      </g>

      {id === 'structure' && (
        <g>
          <polyline className="draw price" pathLength={1} points="12,150 52,98 80,122 132,58 160,86 222,24 252,50 304,12" />
          <text x="80" y="140">HL</text>
          <text x="126" y="50">HH</text>
          <text x="154" y="104">HL</text>
          <text x="216" y="16">HH</text>
          <text x="246" y="68">HL</text>
        </g>
      )}

      {id === 'snr' && (
        <g>
          <line className="level" x1="0" x2="320" y1="40" y2="40" />
          <line className="level level--alt" x1="0" x2="320" y1="132" y2="132" />
          <polyline className="draw price" pathLength={1} points="10,92 40,48 70,126 104,44 136,130 168,50 200,122 236,42 268,92 304,60" />
          <text x="6" y="32">Resistance</text>
          <text x="6" y="150">Support</text>
        </g>
      )}

      {id === 'trendlines' && (
        <g>
          <polyline className="draw price" pathLength={1} points="10,150 40,110 62,128 100,88 124,104 164,62 190,80 232,36 256,52 304,20" />
          <line className="level level--alt" x1="40" y1="137" x2="290" y2="39" />
          <text x="150" y="150">Ascending trendline</text>
        </g>
      )}

      {id === 'priceaction' && (
        <g>
          <g className="candle candle--down">
            <line x1="90" x2="90" y1="60" y2="112" />
            <rect x="77" y="74" width="26" height="24" rx="2" />
          </g>
          <g className="candle candle--up">
            <line x1="150" x2="150" y1="50" y2="124" />
            <rect x="137" y="62" width="26" height="50" rx="2" />
          </g>
          <g className="candle candle--up">
            <line x1="210" x2="210" y1="28" y2="98" />
            <rect x="197" y="40" width="26" height="44" rx="2" />
          </g>
          <text x="150" y="146" textAnchor="middle">Bullish engulfing</text>
        </g>
      )}

      {id === 'smc' && (
        <g>
          <line className="level level--dash" x1="0" x2="320" y1="50" y2="50" />
          <rect className="block" x="140" y="88" width="24" height="18" rx="2" />
          <polyline className="draw price" pathLength={1} points="10,130 46,52 78,96 118,50 150,92 176,34 196,62 230,108 270,130 304,146" />
          <circle className="marker" cx="176" cy="34" r="4" />
          <text x="6" y="44">Liquidity (equal highs)</text>
          <text x="182" y="28">Sweep</text>
          <text x="104" y="124">Order block</text>
        </g>
      )}

      {id === 'ta' && (
        <g>
          <polyline className="draw price" pathLength={1} points="10,110 30,96 52,118 74,84 96,102 118,70 140,92 162,60 184,76 206,48 228,66 252,38 276,54 304,28" />
          <path className="draw level level--alt" pathLength={1} d="M10 116 C70 108 110 96 150 82 S240 56 304 40" fill="none" />
          <text x="8" y="160">Price</text>
          <text x="52" y="160" className="alt">Moving average</text>
        </g>
      )}
    </svg>
  );
}
