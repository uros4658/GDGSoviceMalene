My name is Miloratka. I own the frontend, map, UX, demo polish, and screenshots for the AnchorAI hackathon.

Use the attached AnchorAI plan as the source of truth. My goal is to build the React frontend for a browser-based prototype that recommends eco-safe anchoring spots near Piran/Strunjan.

Build me a complete, runnable frontend implementation plan and code structure for:

1. Frontend stack
- Vite + React + TypeScript
- react-leaflet + leaflet
- fetch or axios
- simple CSS or Tailwind if already available
- backend at http://localhost:8000
- frontend at http://localhost:5173

2. Repository structure
anchorai/
  frontend/
    package.json
    src/
      App.tsx
      api/client.ts
      api/types.ts
      components/MapView.tsx
      components/ControlPanel.tsx
      components/SpotCard.tsx
      components/CyclotomicPanel.tsx
      components/AuthorityDashboard.tsx
      data/fallbackScenario.ts
      styles.css

3. My responsibilities
- Build the demo experience first, not a perfect product.
- Show a map where the idea is obvious in 5 seconds:
  - red Posidonia = never anchor
  - tan/green sand = safe bottom
  - grey circles = existing boats
  - green/blue circles = recommended swing zones
  - red/orange dots = rejected candidates
- Create controls for:
  - boat count
  - boat length
  - chain length
  - wind direction
  - wind speed
  - Bora risk
  - use cyclotomic patterns on/off
  - N roots: 6, 8, 12, 16, 24
- Add one big button: “Optimize safe anchor spots”
- Add one button: “Demo: Bora overnight shift”
- Add backend fallback mode if API fails.
- Create screenshots or screen recording before the final demo.

4. API contracts
Create frontend/src/api/types.ts with the shared API contract:
- SafetyClass
- GeneratedBy
- LatLng
- GeoPolygon
- BoatProfile
- Vessel
- WindState
- BayScenario
- CyclotomicPatternRequest
- RootVector
- CyclotomicPattern
- OptimizeRequest
- AnchorSpot
- RejectedCandidate
- OptimizeResponse

Use WGS84 lat/lon in app state.
Remember GeoJSON coordinate order is [lon, lat], not [lat, lon].

5. API client
Create frontend/src/api/client.ts:
- getScenario(): GET /api/scenario/piran
- optimize(req): POST /api/optimize
- getCyclotomicPatterns(req): POST /api/cyclotomic/patterns

If backend fails:
- use fallbackScenario
- show yellow banner: “Backend offline: demo fallback”
- keep UI usable with mocked OptimizeResponse

6. App state
Use this default request:

const defaultRequest = {
  scenarioId: 'piran-demo-v1',
  incomingBoat: {
    lengthM: 10,
    beamM: 3.2,
    chainLengthM: 30,
    requestedDepthM: 5
  },
  requestedBoatCount: 6,
  wind: {
    directionDeg: 60,
    speedKnots: 12,
    boraRisk: 'medium',
    forecastShiftDeg: 180
  },
  options: {
    useCyclotomic: true,
    nRoot: 12,
    showRejectedCandidates: true,
    safetyBufferM: 8,
    maxSpots: 6
  }
};

App.tsx should own:
- scenario
- request
- response
- selectedSpotId
- selectedPatternId
- loading
- error
- backendOffline

7. Components

App.tsx:
- load scenario on startup
- own global state
- call optimize
- handle fallback mode
- render layout:
  - map left
  - controls/right panel
  - spot card
  - cyclotomic panel
  - authority dashboard

MapView.tsx:
- Leaflet map
- fit bounds to bay boundary
- render bay boundary
- render sand patches
- render Posidonia zones
- render existing vessel markers and swing circles
- render recommended spots and swing circles
- render rejected candidates if enabled
- clicking a spot selects it
- popups show eco score, swing radius, clearance, generatedBy, patternId

ControlPanel.tsx:
- boat count slider 1–12
- boat length input 6–25m
- chain length input 10–80m
- wind direction 0–359
- wind speed input
- Bora risk low/medium/high
- useCyclotomic checkbox
- nRoot select 6/8/12/16/24
- showRejectedCandidates checkbox
- optimize button
- Bora overnight shift demo button

SpotCard.tsx:
- show selected or best recommended spot
- show GPS position
- ecoScore
- safetyClass
- warnings
- generatedBy
- clearanceToPosidoniaM
- clearanceToNearestBoatM
- swingRadiusM
- “why this spot” explanation

CyclotomicPanel.tsx:
- show selected pattern if patternId exists
- show exponents
- show residualAbs
- show balanceScore
- show unit-circle SVG/canvas/list of root vectors
- include explanation:
  “Balanced because vector sum ≈ 0”
- if useCyclotomic is off, show:
  “Cyclotomic layout disabled — using grid fallback”

AuthorityDashboard.tsx:
- boats in bay
- accepted spots
- rejected candidates
- Posidonia avoided count
- average eco score
- computation time

8. Visual rules
- Posidonia polygons: red translucent, popup “Protected Posidonia — no anchoring”
- Sand patches: tan/green translucent, popup “Candidate safe bottom”
- Existing vessels: grey marker + grey swing circle
- Recommended spots: green/blue marker + swing circle
- Rejected candidates: small red/orange dots with reason popup
- Include a visible legend
- Include loading and error states
- Make it readable on a projector

9. Demo flow
Make the UI support this story:
1. Show Piran/Strunjan bay.
2. Point out red Posidonia no-anchor zone.
3. Point out safe sand patches.
4. Click “Optimize safe anchor spots.”
5. Show recommended swing circles and eco scores.
6. Click a recommended spot.
7. Show why it is safe.
8. Show cyclotomic panel with balanced root-of-unity pattern.
9. Increase chain length or boat count and re-run.
10. Show fewer spots or more rejected candidates.
11. Click “Demo: Bora overnight shift.”
12. Show higher risk/warnings.

10. Deliverables I need from you
Give me:
- Step-by-step implementation order
- Exact file contents for each frontend file
- package.json
- TypeScript interfaces
- fallbackScenario.ts
- mocked OptimizeResponse for offline demo
- CSS that looks clean enough for judges
- Run commands
- Debug checklist
- Demo-readiness checklist
- What to prioritize if I only have 2 hours
- What to hardcode if backend integration breaks

Keep the implementation practical. This is a hackathon demo, so make the product story obvious and the UI stable.