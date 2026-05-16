# AnchorAI - Codex Agent Guide

This file is the Codex-facing equivalent of the project guidance in `CLAUDE.md` and `.claude/agents/*`.

## Project Context

AnchorAI is a browser-based hackathon prototype that recommends eco-safe anchoring spots near Piran/Strunjan bay.

Architecture:

```text
frontend/   Vite + React + TypeScript + react-leaflet, port 5173
backend/    FastAPI + Pydantic + Shapely + NumPy, port 8000
```

The frontend sends a nested `OptimizeRequest` JSON payload to `POST /api/optimize`. The backend resolves that request, generates candidate anchor points from cyclotomic patterns plus grid fallback, rejects unsafe candidates, scores valid spots, and returns `OptimizeResponse`.

## Codex Working Rules

- Preserve demo stability over perfect architecture. This is a hackathon prototype.
- Do not break the frontend/backend contract without updating both sides.
- Keep the product story obvious: red Posidonia is no-anchor, tan/green sand is safe bottom, grey boats already exist, green/blue zones are recommended, orange/red dots are rejected.
- Prefer deterministic fallback behavior over clever dynamic behavior.
- If backend integration fails, frontend must remain usable with offline mock data and a visible yellow fallback banner.
- Do not remove demo-friendly hardcoded data unless replacing it with an equally stable path.
- Use WGS84 `{ lat, lon }` in application state. GeoJSON coordinate order is `[lon, lat]` only when explicitly dealing with GeoJSON.
- Avoid large refactors unless required. Small, traceable fixes are better for this repo.

## Current API Contract

Backend endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `GET` | `/api/scenario/piran` | Load mock Piran/Strunjan scenario |
| `POST` | `/api/cyclotomic/patterns` | Generate fallback cyclotomic root patterns |
| `POST` | `/api/optimize` | Run optimizer |
| `GET` | `/api/optimize/demo` | Return cached or default demo optimize response |

Frontend should send the nested request shape:

```json
{
  "scenarioId": "piran-demo-v1",
  "incomingBoat": {
    "lengthM": 10,
    "beamM": 3.2,
    "chainLengthM": 30,
    "requestedDepthM": 5
  },
  "requestedBoatCount": 6,
  "wind": {
    "directionDeg": 60,
    "speedKnots": 12,
    "boraRisk": "medium",
    "forecastShiftDeg": 180
  },
  "options": {
    "useCyclotomic": true,
    "nRoot": 12,
    "showRejectedCandidates": true,
    "safetyBufferM": 8,
    "maxSpots": 6,
    "gridSpacingM": 64
  }
}
```

Backend also accepts older flat fields, but the frontend should prefer the nested shape.

Response fields expected by the frontend:

- `recommendedSpots`
- `rejectedCandidates`
- `existingVessels`
- `cyclotomicPatternsUsed`
- `metrics`

Each recommended spot may include:

- `generatedBy`
- `clearanceToPosidoniaM`
- `clearanceToNearestBoatM`
- `cyclotomicPatternId`

Metrics may include:

- `totalCandidates`
- `accepted`
- `rejected`
- `avgEcoScore`
- `computeTimeMs`
- `posidoniaAvoided`
- `boatsInBay`

## Backend Responsibilities

Primary files:

- `backend/app/main.py` - FastAPI app, CORS, route handlers, demo cache
- `backend/app/models.py` - Pydantic request/response models and validation
- `backend/app/scenario.py` - Scenario loading/cache
- `backend/app/geometry.py` - Lat/lon to local meters, swing radius, circle polygons
- `backend/app/optimizer.py` - Candidate generation, validation, scoring, acceptance
- `backend/app/cyclotomic.py` - Pattern generation entry point
- `backend/app/fallback_patterns.py` - Hardcoded balanced patterns
- `backend/data/piran_demo_scenario.json` - Mock Piran/Strunjan scenario

Backend rules:

- Endpoints must not crash during demo. Return a valid `OptimizeResponse` even on optimizer errors.
- Accept both `"medium"` and `"moderate"` Bora risk values.
- Clamp numeric inputs in the Pydantic model.
- Keep CORS enabled for `localhost:5173` and `127.0.0.1:5173`.
- Supported N roots: `3`, `4`, `6`, `8`, `12`, `16`, `24`.
- Keep optimizer runtime comfortably below demo latency expectations.

Optimizer validation order:

1. Candidate point is inside a sand patch.
2. Swing circle is fully inside bay boundary.
3. Swing circle does not intersect Posidonia.
4. Swing circle does not overlap existing vessel swing circles.
5. Swing circle does not overlap already accepted spots.
6. Depth is within scenario defaults.

Swing radius formula:

```text
swingRadiusM = chainLengthM + 0.5 * boatLengthM + safetyBufferM
```

Eco score formula:

```text
score = 50
  + 15 * bottom_score
  + 10 * depth_score
  + 10 * clearance_score
  + 10 * boat_clearance_score
  + 5 * cyclotomic_balance_score

If boraRisk == "high" and forecast swing is not clear, subtract 8.
Clamp to 0-100.
```

## Frontend Responsibilities

Primary files:

- `frontend/src/App.tsx` - Global state, API calls, layout
- `frontend/src/api/client.ts` - HTTP client
- `frontend/src/api/types.ts` - TypeScript API contract
- `frontend/src/components/MapView.tsx` - Leaflet map and layers
- `frontend/src/components/ControlPanel.tsx` - Inputs and demo actions
- `frontend/src/components/SpotCard.tsx` - Selected recommendation details
- `frontend/src/components/CyclotomicPanel.tsx` - Pattern visual/explanation
- `frontend/src/components/AuthorityDashboard.tsx` - Demo metrics
- `frontend/src/data/fallbackScenario.ts` - Offline fallback scenario and mock response
- `frontend/src/styles.css` - Projector-readable styling

Frontend rules:

- Use the nested `OptimizeRequest` shape by default.
- Boat count should influence `options.maxSpots` and `options.gridSpacingM`, because the backend optimizer directly uses those fields.
- If API calls fail, set `backendOffline`, show the yellow banner, and use `createMockOptimizeResponse()`.
- Do not depend on default Leaflet marker image assets; custom div markers are safer in Vite.
- Keep map colors consistent with the demo legend.
- Keep text readable on a projector: strong contrast, large labels, obvious buttons.
- If a backend field is optional, render a safe fallback instead of crashing.

## Demo Flow

The UI should support this sequence:

1. Show Piran/Strunjan bay.
2. Point out red Posidonia no-anchor zone.
3. Point out tan/green sand patches.
4. Click `Optimize safe anchor spots`.
5. Show recommended swing circles and eco scores.
6. Click a spot and explain clearances.
7. Show cyclotomic panel with balanced vectors.
8. Increase chain length or boat count and re-run.
9. Show fewer accepted spots or more rejected candidates.
10. Click `Demo: Bora overnight shift`.
11. Show higher risk/warnings.

Rejected candidates are not failures. They are evidence that the optimizer filtered unsafe positions. Expected reasons include outside sand patch, outside bay, Posidonia intersection, existing vessel overlap, accepted spot overlap, and bad depth.

## Commands

Backend:

```powershell
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

Frontend:

```powershell
cd frontend
npm install
npm run dev
npm run build
```

Backend smoke checks:

```powershell
Invoke-RestMethod http://localhost:8000/health
Invoke-RestMethod http://localhost:8000/api/scenario/piran
```

Frontend build check:

```powershell
cd frontend
npm run build
```

## Debug Checklist

- Backend offline banner: verify backend is running on port `8000` and CORS includes frontend origin.
- Map blank: verify Leaflet CSS import and scenario response shape.
- No accepted spots: reduce chain length, safety buffer, or requested boat count.
- Too few rejected candidates: lower grid spacing or increase max spots for richer demo output.
- Too many accepted overlaps: inspect swing radius and accepted overlap validation.
- Cyclotomic panel empty: verify `useCyclotomic` is true and backend returned `cyclotomicPatternsUsed`.
- Bora demo does not visibly change: verify frontend sends `wind.boraRisk: "high"` and backend `req.resolve()` uses the override.

## Editing Guidance

- Use small patches and run the narrowest practical validation.
- Keep backend and frontend type names aligned where possible.
- When changing response models, update frontend types and fallback data in the same change.
- When changing optimizer behavior, update visible UI copy only if the demo story changes.
- Do not commit generated build output or dependency folders.
