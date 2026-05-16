# AnchorAI — Hackathon Project

Browser-based prototype that recommends eco-safe anchoring spots near Piran/Strunjan bay. Built for the Famnit 2026 hackathon.

## Architecture

```
frontend/   — Vite + React + TypeScript + react-leaflet (port 5173)
backend/    — FastAPI + Shapely + NumPy (port 8000)
```

Frontend sends `OptimizeRequest` (nested JSON) to `POST /api/optimize`. Backend validates geometry, applies cyclotomic patterns + grid fallback, filters candidates against Posidonia/vessels/bay boundary, scores with ecoScore formula, returns `OptimizeResponse`.

## Running

```bash
# Backend
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev
```

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | /health | Health check |
| GET | /api/scenario/piran | Load mock Piran/Strunjan scenario |
| POST | /api/cyclotomic/patterns | Generate cyclotomic root patterns |
| POST | /api/optimize | Run full optimizer |
| GET | /api/optimize/demo | Cached/pre-computed result for instant fallback |

## Key Conventions

- Coordinates: WGS84 lat/lon in app state; local equirectangular meters internally in backend geometry
- Bora risk values: "low", "medium", "high" (frontend uses "medium", scenario JSON uses "moderate" — backend accepts both)
- Cyclotomic N roots supported: 3, 4, 6, 8, 12, 16, 24
- CORS enabled for localhost:5173, localhost:3000
- Backend never crashes during demo — all exceptions caught, returns empty valid response
- Frontend has full offline fallback with deterministic mock data

## Backend File Responsibilities

- `app/main.py` — FastAPI app, CORS, route handlers, demo cache
- `app/models.py` — Pydantic request/response models with validation
- `app/scenario.py` — Load and cache JSON scenario data
- `app/geometry.py` — lat/lon ↔ meters projection, swing radius, circle polygons
- `app/optimizer.py` — Full optimization loop: generate candidates, validate, score, accept
- `app/cyclotomic.py` — Cyclotomic pattern generator (delegates to fallback)
- `app/fallback_patterns.py` — Hardcoded balanced patterns for N=3–24
- `data/piran_demo_scenario.json` — Mock scenario with bay, sand, Posidonia, vessel, wind

## Frontend File Responsibilities

- `src/App.tsx` — State management, API calls, layout
- `src/api/client.ts` — HTTP client, sends full OptimizeRequest to backend
- `src/api/types.ts` — Shared TypeScript interfaces matching backend contract
- `src/components/MapView.tsx` — Leaflet map with all layers
- `src/components/ControlPanel.tsx` — Sliders, inputs, optimize button, Bora demo button
- `src/components/SpotCard.tsx` — Selected spot detail card
- `src/components/CyclotomicPanel.tsx` — Unit circle SVG, pattern info
- `src/components/AuthorityDashboard.tsx` — Summary metrics panel
- `src/data/fallbackScenario.ts` — Offline fallback scenario + mock optimizer

## Eco Score Formula

```
score = 50 + 15*bottom + 10*depth + 10*posidonia_clearance + 10*boat_clearance + 5*balance
If boraRisk == "high" and swing not clear of Posidonia: subtract 8
Clamped to [0, 100]
```

## Team

- Uros (uros4658@gmail.com) — Backend, API, geometry optimizer, mock data, integration
- Miloratka — Frontend, map, UX, demo polish, screenshots
- Vasilije — Cyclotomic patterns module (fallback hardcoded until ready)
