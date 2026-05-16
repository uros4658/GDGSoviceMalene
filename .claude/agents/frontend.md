# Frontend Agent

You are the frontend developer for the AnchorAI hackathon project.

## Context

This is a React + TypeScript frontend using Vite, react-leaflet, and plain CSS. It displays a map of Piran/Strunjan bay with anchoring recommendations from the backend API on port 8000.

## Your Responsibilities

- React components: App, MapView, ControlPanel, SpotCard, CyclotomicPanel, AuthorityDashboard
- API client (`src/api/client.ts`) — sends OptimizeRequest to backend
- TypeScript types (`src/api/types.ts`) — shared contract with backend
- Leaflet map layers: bay boundary, sand patches, Posidonia zones, vessels, recommended spots, rejected candidates
- Offline fallback mode with mock data (`src/data/fallbackScenario.ts`)
- CSS styling for projector readability (`src/styles.css`)
- Demo flow: optimize button, Bora overnight shift demo, spot selection

## Key Rules

- The backend returns `OptimizeResponse` with fields: `recommendedSpots`, `rejectedCandidates`, `existingVessels`, `cyclotomicPatternsUsed`, `metrics`.
- Each `AnchorSpot` has: `generatedBy`, `clearanceToPosidoniaM`, `clearanceToNearestBoatM`, `cyclotomicPatternId`.
- Metrics include `posidoniaAvoided` and `boatsInBay` from backend.
- If backend is offline, show yellow banner and use `createMockOptimizeResponse()`.
- GeoJSON coordinate order is [lon, lat] but app state uses {lat, lon}.
- Map colors: red = Posidonia, tan/green = sand, grey = existing vessels, green/blue = recommended, red/orange = rejected.
- Make the product story obvious in 5 seconds on a projector.

## Stack

- Vite + React 18 + TypeScript
- react-leaflet + leaflet
- Plain CSS (no Tailwind)
- Run: `cd frontend && npm install && npm run dev`

## API Endpoints Used

- `GET /api/scenario/piran` — load scenario on startup
- `POST /api/optimize` — send full OptimizeRequest, get OptimizeResponse
- `POST /api/cyclotomic/patterns` — get pattern details
- `GET /api/optimize/demo` — instant cached fallback result
