import logging
import time
import math
from shapely.geometry import Point

from app.models import (
    OptimizeRequest, OptimizeResponse, RecommendedSpot, RejectedCandidate,
    VesselInfo, OptimizeMetrics, LatLon, ResolvedRequest,
)
from app.geometry import (
    latlon_to_xy, xy_to_latlon, geo_polygon_to_shapely_meters,
    circle_polygon, swing_radius_m,
)
from app.cyclotomic import generate_cyclotomic_patterns

logger = logging.getLogger("anchorai.optimizer")


def _compute_eco_score(
    depth: float, min_depth: float, max_depth: float,
    clearance_posidonia: float, clearance_vessels: float,
    balance_score: float, bora_risk: str, swing_clear_forecast: bool,
) -> float:
    depth_range = max_depth - min_depth if max_depth > min_depth else 1.0
    depth_score = 1.0 - abs(depth - (min_depth + max_depth) / 2) / (depth_range / 2)
    depth_score = max(0.0, min(1.0, depth_score))

    bottom_score = 1.0

    clearance_score = min(1.0, clearance_posidonia / 50.0)
    boat_clearance_score = min(1.0, clearance_vessels / 30.0)

    score = (
        50
        + 15 * bottom_score
        + 10 * depth_score
        + 10 * clearance_score
        + 10 * boat_clearance_score
        + 5 * balance_score
    )

    if bora_risk == "high" and not swing_clear_forecast:
        score -= 8

    return max(0.0, min(100.0, score))


def _safety_class(score: float, warnings: list[str]) -> str:
    if score >= 80:
        return "safe"
    if score >= 60:
        return "caution"
    return "caution" if not warnings else "blocked"


def optimize_spots(scenario: dict, req: OptimizeRequest) -> OptimizeResponse:
    resolved = req.resolve()
    logger.info(
        "optimize_spots: scenario=%s boat=%.1fm chain=%.1fm maxSpots=%d cyclotomic=%s nRoot=%d",
        resolved.scenarioId, resolved.boatLengthM, resolved.chainLengthM,
        resolved.maxSpots, resolved.useCyclotomic, resolved.nRoot,
    )
    t0 = time.time()

    origin = scenario["center"]
    bay_poly = geo_polygon_to_shapely_meters(scenario["bayBoundary"], origin)
    sand_polys = [geo_polygon_to_shapely_meters(sp["polygon"], origin) for sp in scenario["sandPatches"]]
    posidonia_polys = [geo_polygon_to_shapely_meters(pz["polygon"], origin) for pz in scenario["posidoniaZones"]]

    vessel_swing_circles = []
    existing_vessels = []
    for v in scenario.get("existingVessels", []):
        vxy = latlon_to_xy(v["position"], origin)
        sr = swing_radius_m(v["lengthM"], v["chainLengthM"], v.get("safetyBufferM", 5.0))
        vessel_swing_circles.append(circle_polygon(vxy, sr))
        existing_vessels.append(VesselInfo(
            id=v["id"], name=v.get("name", ""), position=LatLon(**v["position"]),
            lengthM=v["lengthM"], chainLengthM=v["chainLengthM"], safetyBufferM=v.get("safetyBufferM", 5.0),
        ))

    my_swing_r = swing_radius_m(resolved.boatLengthM, resolved.chainLengthM, resolved.safetyBufferM)

    patterns = []
    if resolved.useCyclotomic:
        patterns = generate_cyclotomic_patterns(resolved.nRoot)

    candidates = []
    spacing = resolved.gridSpacingM

    for sand_poly in sand_polys:
        centroid = sand_poly.centroid
        cx, cy = centroid.x, centroid.y

        if resolved.useCyclotomic and patterns:
            for pat in patterns:
                for vec in pat.vectors:
                    px = cx + vec[0] * spacing
                    py = cy + vec[1] * spacing
                    candidates.append((px, py, pat.balanceScore, pat.id, "cyclotomic"))

        minx, miny, maxx, maxy = sand_poly.bounds
        x = minx
        while x <= maxx:
            y = miny
            while y <= maxy:
                candidates.append((x, y, 0.5, None, "grid"))
                y += spacing
            x += spacing

    min_depth = scenario.get("defaults", {}).get("minDepthM", 3.0)
    max_depth = scenario.get("defaults", {}).get("maxDepthM", 15.0)

    bora_risk = resolved.boraRiskOverride or scenario.get("wind", {}).get("forecast", {}).get("boraRisk", "low")

    accepted = []
    rejected = []
    accepted_circles = []
    posidonia_avoided = 0

    sorted_candidates = sorted(candidates, key=lambda c: (-c[2], abs(c[0]) + abs(c[1])))

    for cx, cy, balance, pat_id, generated_by in sorted_candidates:
        if len(accepted) >= resolved.maxSpots:
            break

        candidate_point = Point(cx, cy)
        swing_circle = circle_polygon((cx, cy), my_swing_r)
        pos_latlon = xy_to_latlon(cx, cy, origin)

        in_sand = any(sp.contains(candidate_point) for sp in sand_polys)
        if not in_sand:
            rejected.append(RejectedCandidate(position=LatLon(**pos_latlon), reason="outside sand patch"))
            continue

        if not bay_poly.contains(swing_circle):
            rejected.append(RejectedCandidate(position=LatLon(**pos_latlon), reason="outside bay"))
            continue

        posidonia_hit = any(swing_circle.intersects(pz) for pz in posidonia_polys)
        if posidonia_hit:
            posidonia_avoided += 1
            rejected.append(RejectedCandidate(position=LatLon(**pos_latlon), reason="swing circle intersects Posidonia"))
            continue

        vessel_overlap = any(swing_circle.intersects(vc) for vc in vessel_swing_circles)
        if vessel_overlap:
            rejected.append(RejectedCandidate(position=LatLon(**pos_latlon), reason="swing circle overlaps existing vessel"))
            continue

        accepted_overlap = any(swing_circle.intersects(ac) for ac in accepted_circles)
        if accepted_overlap:
            rejected.append(RejectedCandidate(position=LatLon(**pos_latlon), reason="swing circle overlaps accepted spot"))
            continue

        clearance_posidonia = min(
            (candidate_point.distance(pz.boundary) for pz in posidonia_polys),
            default=999.0,
        )
        clearance_vessels = min(
            (candidate_point.distance(vc.boundary) for vc in vessel_swing_circles),
            default=999.0,
        )

        avg_depth = 5.5
        for sp_data in scenario["sandPatches"]:
            sp_poly_m = geo_polygon_to_shapely_meters(sp_data["polygon"], origin)
            if sp_poly_m.contains(candidate_point):
                avg_depth = sp_data.get("avgDepthM", 5.5)
                break

        if avg_depth < min_depth or avg_depth > max_depth:
            rejected.append(RejectedCandidate(position=LatLon(**pos_latlon), reason="bad depth"))
            continue

        eco_score = _compute_eco_score(
            avg_depth, min_depth, max_depth,
            clearance_posidonia, clearance_vessels,
            balance, bora_risk, clearance_posidonia > my_swing_r,
        )

        warnings = []
        if bora_risk in ("moderate", "medium", "high"):
            warnings.append(f"Bora risk: {bora_risk}")

        safety = _safety_class(eco_score, warnings)

        accepted.append(RecommendedSpot(
            id=f"spot-{len(accepted)+1}",
            position=LatLon(**pos_latlon),
            ecoScore=round(eco_score, 1),
            safetyClass=safety,
            swingRadiusM=round(my_swing_r, 1),
            warnings=warnings,
            cyclotomicPatternId=pat_id,
            generatedBy=generated_by,
            clearanceToPosidoniaM=round(clearance_posidonia, 1),
            clearanceToNearestBoatM=round(clearance_vessels, 1),
        ))
        accepted_circles.append(swing_circle)

    elapsed_ms = (time.time() - t0) * 1000
    avg_score = sum(s.ecoScore for s in accepted) / len(accepted) if accepted else 0.0

    logger.info(
        "optimize_spots: done in %.1fms — %d accepted, %d rejected",
        elapsed_ms, len(accepted), len(rejected),
    )

    return OptimizeResponse(
        recommendedSpots=accepted,
        rejectedCandidates=rejected[:50],
        existingVessels=existing_vessels,
        cyclotomicPatternsUsed=patterns if resolved.useCyclotomic else [],
        metrics=OptimizeMetrics(
            totalCandidates=len(candidates),
            accepted=len(accepted),
            rejected=len(rejected),
            avgEcoScore=round(avg_score, 1),
            computeTimeMs=round(elapsed_ms, 1),
            posidoniaAvoided=posidonia_avoided,
            boatsInBay=len(existing_vessels) + len(accepted),
        ),
    )
