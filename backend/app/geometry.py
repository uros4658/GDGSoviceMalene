import math
import numpy as np
from shapely.geometry import Polygon, Point


def latlon_to_xy(pos: dict, origin: dict) -> tuple[float, float]:
    lat_rad = math.radians(origin["lat"])
    x = (pos["lon"] - origin["lon"]) * 111320 * math.cos(lat_rad)
    y = (pos["lat"] - origin["lat"]) * 110540
    return (x, y)


def xy_to_latlon(x: float, y: float, origin: dict) -> dict:
    lat_rad = math.radians(origin["lat"])
    lon = origin["lon"] + x / (111320 * math.cos(lat_rad))
    lat = origin["lat"] + y / 110540
    return {"lat": lat, "lon": lon}


def geo_polygon_to_shapely_meters(poly: list[dict], origin: dict) -> Polygon:
    coords = [latlon_to_xy(p, origin) for p in poly]
    return Polygon(coords)


def circle_polygon(center_xy: tuple[float, float], radius_m: float, n_points: int = 32) -> Polygon:
    angles = np.linspace(0, 2 * math.pi, n_points, endpoint=False)
    coords = [(center_xy[0] + radius_m * math.cos(a), center_xy[1] + radius_m * math.sin(a)) for a in angles]
    return Polygon(coords)


def swing_radius_m(boat_length_m: float, chain_length_m: float, safety_buffer_m: float) -> float:
    return chain_length_m + 0.5 * boat_length_m + safety_buffer_m
