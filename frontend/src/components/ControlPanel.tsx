import { OptimizeRequest } from '../api/types';

interface ControlPanelProps {
  request: OptimizeRequest;
  loading: boolean;
  onChange: (request: OptimizeRequest) => void;
  onOptimize: () => void;
  onBoraDemo: () => void;
}

const nRootOptions = [6, 8, 12, 16, 24];

function gridSpacingForBoatCount(boatCount: number) {
  return Math.max(24, Math.min(80, 88 - boatCount * 4));
}

export default function ControlPanel({ request, loading, onChange, onOptimize, onBoraDemo }: ControlPanelProps) {
  function patch(update: Partial<OptimizeRequest>) {
    onChange({ ...request, ...update });
  }

  function patchBoat(update: Partial<OptimizeRequest['incomingBoat']>) {
    patch({ incomingBoat: { ...request.incomingBoat, ...update } });
  }

  function patchWind(update: Partial<OptimizeRequest['wind']>) {
    patch({ wind: { ...request.wind, ...update } });
  }

  function patchOptions(update: Partial<OptimizeRequest['options']>) {
    patch({ options: { ...request.options, ...update } });
  }

  return (
    <section className="panel controls">
      <div className="panel-heading">
        <p className="eyebrow">Inputs</p>
        <h2>Optimize safe anchor spots</h2>
      </div>

      <label>
        <span>Boat count: {request.requestedBoatCount}</span>
        <input
          type="range"
          min="1"
          max="12"
          value={request.requestedBoatCount}
          onChange={(event) => {
            const boatCount = Number(event.target.value);
            patch({
              requestedBoatCount: boatCount,
              options: {
                ...request.options,
                maxSpots: boatCount,
                gridSpacingM: gridSpacingForBoatCount(boatCount),
              },
            });
          }}
        />
      </label>

      <div className="field-grid">
        <label>
          <span>Boat length</span>
          <input
            type="number"
            min="6"
            max="25"
            value={request.incomingBoat.lengthM}
            onChange={(event) => patchBoat({ lengthM: Number(event.target.value) })}
          />
        </label>
        <label>
          <span>Chain length</span>
          <input
            type="number"
            min="10"
            max="80"
            value={request.incomingBoat.chainLengthM}
            onChange={(event) => patchBoat({ chainLengthM: Number(event.target.value) })}
          />
        </label>
        <label>
          <span>Wind dir</span>
          <input
            type="number"
            min="0"
            max="359"
            value={request.wind.directionDeg}
            onChange={(event) => patchWind({ directionDeg: Number(event.target.value) })}
          />
        </label>
        <label>
          <span>Wind kts</span>
          <input
            type="number"
            min="0"
            max="60"
            value={request.wind.speedKnots}
            onChange={(event) => patchWind({ speedKnots: Number(event.target.value) })}
          />
        </label>
      </div>

      <div className="field-grid">
        <label>
          <span>Bora risk</span>
          <select
            value={request.wind.boraRisk}
            onChange={(event) => patchWind({ boraRisk: event.target.value as OptimizeRequest['wind']['boraRisk'] })}
          >
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
        </label>
        <label>
          <span>N roots</span>
          <select value={request.options.nRoot} onChange={(event) => patchOptions({ nRoot: Number(event.target.value) })}>
            {nRootOptions.map((nRoot) => (
              <option key={nRoot} value={nRoot}>
                {nRoot}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Grid spacing</span>
          <input
            type="number"
            min="10"
            max="100"
            value={request.options.gridSpacingM}
            onChange={(event) => patchOptions({ gridSpacingM: Number(event.target.value) })}
          />
        </label>
      </div>

      <label className="check-row">
        <input
          type="checkbox"
          checked={request.options.useCyclotomic}
          onChange={(event) => patchOptions({ useCyclotomic: event.target.checked })}
        />
        <span>Use cyclotomic patterns</span>
      </label>

      <label className="check-row">
        <input
          type="checkbox"
          checked={request.options.showRejectedCandidates}
          onChange={(event) => patchOptions({ showRejectedCandidates: event.target.checked })}
        />
        <span>Show rejected candidates</span>
      </label>

      <div className="button-row">
        <button className="primary" onClick={onOptimize} disabled={loading}>
          {loading ? 'Optimizing...' : 'Optimize safe anchor spots'}
        </button>
        <button className="secondary" onClick={onBoraDemo} disabled={loading}>
          Demo: Bora overnight shift
        </button>
      </div>
    </section>
  );
}
