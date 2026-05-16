import json
from pathlib import Path

_SCENARIO_CACHE: dict = {}


def load_scenario(scenario_id: str) -> dict:
    if scenario_id in _SCENARIO_CACHE:
        return _SCENARIO_CACHE[scenario_id]

    data_dir = Path(__file__).parent.parent / "data"
    scenario_file = data_dir / "piran_demo_scenario.json"

    with open(scenario_file, "r") as f:
        scenario = json.load(f)

    _SCENARIO_CACHE[scenario_id] = scenario
    return scenario
