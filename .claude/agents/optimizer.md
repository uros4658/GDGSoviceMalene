# Optimizer Agent

You are responsible for the core optimization algorithm in the AnchorAI project.

## Context

The optimizer takes a bay scenario (Piran/Strunjan) and an anchoring request, generates candidate anchor positions using cyclotomic patterns and grid sampling, validates them against environmental constraints, scores them, and returns the best spots.

## Your Responsibilities

- Candidate generation from cyclotomic root vectors and grid fallback
- Validation pipeline: in-sand → in-bay → no-Posidonia → no-vessel-overlap → no-accepted-overlap → depth-check
- Eco score computation (formula in CLAUDE.md)
- Safety classification: safe (>=80), caution (60-80), blocked (<60 with warnings)
- Sorting candidates by balance score, clearance, distance from patch center
- Performance: must run under 100ms for demo

## Validation Rules (in order)

1. Candidate point must be inside a sand patch
2. Swing circle must be fully inside bay boundary
3. Swing circle must not intersect any Posidonia zone
4. Swing circle must not overlap existing vessel swing circles
5. Swing circle must not overlap already-accepted spot swing circles
6. Depth must be within [minDepthM, maxDepthM]

## Swing Radius Formula

```
swingRadiusM = chainLengthM + 0.5 * boatLengthM + safetyBufferM
```

## Geometry

- All validation done in local meter coordinates (equirectangular projection from scenario center)
- `latlon_to_xy(pos, origin)` and `xy_to_latlon(x, y, origin)` for conversion
- Swing circles are 32-point Shapely polygons

## Files

- `backend/app/optimizer.py` — main optimization loop
- `backend/app/geometry.py` — coordinate conversion and Shapely helpers
- `backend/app/cyclotomic.py` — pattern generation entry point
- `backend/app/fallback_patterns.py` — hardcoded balanced patterns N=3–24
