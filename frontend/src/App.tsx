import { useEffect, useMemo, useState } from 'react';
import { getScenario, optimize } from './api/client';
import { BayScenario, OptimizeRequest, OptimizeResponse } from './api/types';
import AuthorityDashboard from './components/AuthorityDashboard';
import ControlPanel from './components/ControlPanel';
import CyclotomicPanel from './components/CyclotomicPanel';
import MapView from './components/MapView';
import SpotCard from './components/SpotCard';
import { createMockOptimizeResponse, fallbackScenario } from './data/fallbackScenario';

const defaultRequest: OptimizeRequest = {
  scenarioId: 'piran-demo-v1',
  incomingBoat: {
    lengthM: 10,
    beamM: 3.2,
    chainLengthM: 30,
    requestedDepthM: 5,
  },
  requestedBoatCount: 6,
  wind: {
    directionDeg: 60,
    speedKnots: 12,
    boraRisk: 'medium',
    forecastShiftDeg: 180,
  },
  options: {
    useCyclotomic: true,
    nRoot: 12,
    showRejectedCandidates: true,
    safetyBufferM: 8,
    maxSpots: 6,
    gridSpacingM: 64,
  },
};

export default function App() {
  const [scenario, setScenario] = useState<BayScenario>(fallbackScenario);
  const [request, setRequest] = useState<OptimizeRequest>(defaultRequest);
  const [response, setResponse] = useState<OptimizeResponse | null>(() => createMockOptimizeResponse(defaultRequest));
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>('mock-spot-1');
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);

  useEffect(() => {
    let mounted = true;

    getScenario()
      .then(async (remoteScenario) => {
        if (!mounted) return;
        setScenario(remoteScenario);
        setBackendOffline(false);
        const result = await optimize(defaultRequest);
        if (!mounted) return;
        setResponse(result);
        setSelectedSpotId(result.recommendedSpots[0]?.id ?? null);
      })
      .catch(() => {
        if (!mounted) return;
        setScenario(fallbackScenario);
        setBackendOffline(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const selectedSpot = useMemo(() => {
    if (!response?.recommendedSpots.length) return null;
    return response.recommendedSpots.find((spot) => spot.id === selectedSpotId) ?? response.recommendedSpots[0];
  }, [response, selectedSpotId]);

  useEffect(() => {
    const patternId = selectedSpot?.cyclotomicPatternId ?? selectedSpot?.patternId ?? null;
    setSelectedPatternId(patternId);
  }, [selectedSpot]);

  async function runOptimize(nextRequest = request) {
    setLoading(true);
    setError(null);

    try {
      const result = await optimize(nextRequest);
      setResponse(result);
      setSelectedSpotId(result.recommendedSpots[0]?.id ?? null);
      setBackendOffline(false);
    } catch (err) {
      const fallback = createMockOptimizeResponse(nextRequest);
      setResponse(fallback);
      setSelectedSpotId(fallback.recommendedSpots[0]?.id ?? null);
      setBackendOffline(true);
      setError(err instanceof Error ? `API failed: ${err.message}` : 'API failed: using fallback demo data.');
    } finally {
      setLoading(false);
    }
  }

  function updateRequest(next: OptimizeRequest) {
    setRequest(next);
  }

  function triggerBoraDemo() {
    const next = {
      ...request,
      wind: {
        ...request.wind,
        directionDeg: 45,
        speedKnots: 32,
        boraRisk: 'high' as const,
        forecastShiftDeg: 180,
      },
      incomingBoat: {
        ...request.incomingBoat,
        chainLengthM: Math.max(request.incomingBoat.chainLengthM, 45),
      },
      options: {
        ...request.options,
        maxSpots: Math.min(request.options.maxSpots, 4),
        gridSpacingM: Math.max(request.options.gridSpacingM, 48),
      },
    };
    setRequest(next);
    void runOptimize(next);
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">AnchorAI Hackathon Demo</p>
          <h1>Eco-safe anchoring near Piran and Strunjan</h1>
          <p className="hero-copy">
            Red is protected Posidonia. Tan-green is safe bottom. The optimizer keeps swing circles out of seagrass and away from boats.
          </p>
        </div>
        <div className="status-stack">
          {backendOffline && <div className="banner warning">Backend offline: demo fallback</div>}
          {loading && <div className="banner neutral">Optimizing safe anchor spots...</div>}
          {error && <div className="banner subtle">{error}</div>}
        </div>
      </header>

      <section className="workspace">
        <MapView
          scenario={scenario}
          response={response}
          selectedSpotId={selectedSpot?.id ?? null}
          showRejectedCandidates={request.options.showRejectedCandidates}
          onSelectSpot={setSelectedSpotId}
        />

        <aside className="side-panel">
          <ControlPanel
            request={request}
            loading={loading}
            onChange={updateRequest}
            onOptimize={() => void runOptimize()}
            onBoraDemo={triggerBoraDemo}
          />
          <SpotCard spot={selectedSpot} />
          <CyclotomicPanel
            useCyclotomic={request.options.useCyclotomic}
            patterns={response?.cyclotomicPatternsUsed ?? []}
            selectedPatternId={selectedPatternId}
          />
          <AuthorityDashboard scenario={scenario} response={response} />
        </aside>
      </section>
    </main>
  );
}
