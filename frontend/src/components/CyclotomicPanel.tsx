import { CyclotomicPattern } from '../api/types';

interface CyclotomicPanelProps {
  useCyclotomic: boolean;
  patterns: CyclotomicPattern[];
  selectedPatternId: string | null;
}

export default function CyclotomicPanel({ useCyclotomic, patterns, selectedPatternId }: CyclotomicPanelProps) {
  if (!useCyclotomic) {
    return (
      <section className="panel">
        <p className="eyebrow">Cyclotomic layout</p>
        <h2>Disabled</h2>
        <p className="muted">Cyclotomic layout disabled - using grid fallback.</p>
      </section>
    );
  }

  const pattern = patterns.find((item) => item.id === selectedPatternId) ?? patterns[0];

  if (!pattern) {
    return (
      <section className="panel">
        <p className="eyebrow">Cyclotomic layout</p>
        <h2>Waiting for optimize</h2>
        <p className="muted">Run optimization to show balanced root-of-unity patterns.</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <p className="eyebrow">Cyclotomic layout</p>
        <h2>{pattern.id}</h2>
      </div>
      <div className="root-visual" aria-label="Unit circle root vector plot">
        <svg viewBox="-60 -60 120 120" role="img">
          <circle cx="0" cy="0" r="45" fill="none" stroke="#93a89d" strokeWidth="1.5" />
          <line x1="-54" y1="0" x2="54" y2="0" stroke="#d2d9d1" strokeWidth="1" />
          <line x1="0" y1="-54" x2="0" y2="54" stroke="#d2d9d1" strokeWidth="1" />
          {pattern.vectors.map(([x, y], index) => (
            <g key={`${x}-${y}-${index}`}>
              <line x1="0" y1="0" x2={x * 45} y2={-y * 45} stroke="#0f766e" strokeWidth="2" />
              <circle cx={x * 45} cy={-y * 45} r="4" fill="#08a47c" />
            </g>
          ))}
        </svg>
        <div>
          <p>Exponents: {pattern.exponents.join(', ')}</p>
          <p>Residual abs: {pattern.residualAbs}</p>
          <p>Balance score: {Math.round(pattern.balanceScore * 100)}%</p>
        </div>
      </div>
      <p className="muted">Balanced because vector sum ~= 0. {pattern.explanation}</p>
    </section>
  );
}
