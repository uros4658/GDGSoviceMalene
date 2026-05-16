import { BayScenario, OptimizeResponse } from '../api/types';

interface AuthorityDashboardProps {
  scenario: BayScenario;
  response: OptimizeResponse | null;
}

export default function AuthorityDashboard({ scenario, response }: AuthorityDashboardProps) {
  const posidoniaAvoided = response?.metrics.posidoniaAvoided
    ?? response?.rejectedCandidates.filter((candidate) => candidate.reason.toLowerCase().includes('posidonia')).length
    ?? 0;
  const boatsInBay = response?.metrics.boatsInBay
    ?? (scenario.existingVessels.length + (response?.metrics.accepted ?? 0));

  return (
    <section className="panel authority">
      <p className="eyebrow">Authority view</p>
      <h2>Live bay summary</h2>
      <div className="dashboard-grid">
        <Metric label="Boats in bay" value={boatsInBay} />
        <Metric label="Accepted spots" value={response?.metrics.accepted ?? 0} />
        <Metric label="Rejected" value={response?.metrics.rejected ?? 0} />
        <Metric label="Posidonia avoided" value={posidoniaAvoided} />
        <Metric label="Avg eco score" value={response?.metrics.avgEcoScore ?? 0} />
        <Metric label="Compute time" value={`${response?.metrics.computeTimeMs ?? 0}ms`} />
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
